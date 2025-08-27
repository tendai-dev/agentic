import puppeteer, { Browser, Page } from 'puppeteer';

interface BookingRequest {
  date: string;
  timeSlot: string;
  court: string;
  username: string;
  password: string;
}

interface BookingResult {
  success: boolean;
  message: string;
  bookingDetails?: any;
}

export class BalleJauneBookingService {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async initialize(): Promise<void> {
    this.browser = await puppeteer.launch({ 
      headless: true, // Use headless for better performance
      args: [
        '--no-sandbox', 
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ]
    });
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1366, height: 768 });
    
    // Set a longer timeout for operations
    this.page.setDefaultTimeout(30000);
  }

  async login(username: string, password: string): Promise<boolean> {
    if (!this.page) throw new Error('Browser not initialized');

    try {
      console.log('🔐 Authenticating with BalleJaune...');
      
      // Navigate to the club's BalleJaune page
      await this.page.goto('https://ballejaune.com/club/bandol', { 
        waitUntil: 'networkidle2' 
      });

      // Handle cookie consent if present
      try {
        await new Promise(resolve => setTimeout(resolve, 2000));
        await this.page.evaluate(() => {
          const buttons = Array.from(document.querySelectorAll('button'));
          const okButton = buttons.find(button => 
            button.textContent?.includes('OK') || 
            button.textContent?.includes('Accepter')
          );
          if (okButton) {
            (okButton as HTMLButtonElement).click();
          }
        });
      } catch (e) {
        // Cookie banner might not be present
      }

      // Wait for the auth form to be present
      await this.page.waitForSelector('form#auth-form', { timeout: 10000 });

      // Extract form data and CSRF token like the Python code
      const formData = await this.page.evaluate(() => {
        const form = document.querySelector('form#auth-form') as HTMLFormElement;
        if (!form) return null;

        const data: any = {};
        
        // Get all hidden fields (including CSRF token)
        const hiddenInputs = form.querySelectorAll('input[type="hidden"]');
        hiddenInputs.forEach((input: any) => {
          if (input.name && input.value !== undefined) {
            data[input.name] = input.value;
          }
        });

        // Get form action
        data.action = form.action || form.getAttribute('action') || '';
        
        return data;
      });

      if (!formData) {
        throw new Error('Auth form not found');
      }

      console.log('📝 Submitting login credentials with CSRF token...');

      // Submit the form using the same approach as Python code
      const loginSuccess = await this.page.evaluate((username, password, formData) => {
        const form = document.querySelector('form#auth-form') as HTMLFormElement;
        if (!form) return false;

        // Find username and password fields
        const usernameField = form.querySelector('input[name="username"]') as HTMLInputElement;
        const passwordField = form.querySelector('input[name="password"]') as HTMLInputElement;
        
        if (!usernameField || !passwordField) return false;

        // Fill in the form data exactly like Python code
        usernameField.value = username;
        passwordField.value = password;

        // Set additional fields if they exist
        const cookieField = form.querySelector('input[name="cookie_enabled"]') as HTMLInputElement;
        if (cookieField) cookieField.value = 'true';

        const rememberField = form.querySelector('input[name="remember"]') as HTMLInputElement;
        if (rememberField) rememberField.value = '1';

        // Submit the form
        form.submit();
        return true;
      }, username, password, formData);

      if (!loginSuccess) {
        throw new Error('Could not submit login form');
      }

      // Wait for login to process and check for success
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Check if login was successful - look for 'reservation' in page like Python code
      const isLoggedIn = await this.page.evaluate(() => {
        const pageText = document.body.innerText.toLowerCase();
        return pageText.includes('reservation') || pageText.includes('planning') || pageText.includes('réservation');
      });

      if (isLoggedIn) {
        console.log('✅ Successfully authenticated with BalleJaune!');
        return true;
      } else {
        console.log('❌ Login failed - no reservation page found');
        return false;
      }

    } catch (error) {
      console.error('❌ Authentication error:', error);
      return false;
    }
  }

  async navigateToBooking(): Promise<boolean> {
    if (!this.page) throw new Error('Browser not initialized');

    try {
      // Look for booking/reservation links
      const bookingSelectors = [
        'a[href*="reservation"]',
        'a[href*="planning"]'
      ];

      // Try standard selectors first
      let foundLink = false;
      for (const selector of bookingSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 3000 });
          await this.page.click(selector);
          await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 });
          foundLink = true;
          break;
        } catch (e) {
          // Try next selector
        }
      }

      // If standard selectors didn't work, try finding by text content
      if (!foundLink) {
        const linkClicked = await this.page.evaluate(() => {
          const links = Array.from(document.querySelectorAll('a'));
          const link = links.find(link => 
            link.textContent?.toLowerCase().includes('réservation') ||
            link.textContent?.toLowerCase().includes('planning') ||
            link.textContent?.toLowerCase().includes('plannings')
          );

          if (link) {
            link.click();
            return true;
          }
          return false;
        });

        if (linkClicked) {
          await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 });
          foundLink = true;
        }
      }

      // If still no link found, try direct URL
      if (!foundLink) {
        await this.page.goto('https://ballejaune.com/club/bandol/planning', { waitUntil: 'networkidle2' });
        foundLink = true;
      }

      return foundLink;
    } catch (error) {
      console.error('Failed to navigate to booking page:', error);
      return false;
    }
  }

  async selectDateAndTime(date: string, timeSlot: string): Promise<boolean> {
    if (!this.page) throw new Error('Browser not initialized');

    try {
      // Wait for calendar or date picker
      await this.page.waitForSelector('[data-date], .calendar, .date-picker, input[type="date"]', { timeout: 10000 });

      // Handle date selection - this will vary based on BalleJaune's interface
      const dateElements = await this.page.$$eval('[data-date]', elements => 
        elements.map(el => ({ text: el.textContent, value: el.getAttribute('data-date') }))
      );

      // Find the target date
      const targetDate = dateElements.find(el => el.value === date || el.text?.includes(date));
      if (targetDate) {
        await this.page.click(`[data-date="${targetDate.value}"]`);
      }

      // Wait for time slots to load
      await this.page.waitForSelector('[data-time], .time-slot', { timeout: 5000 });

      // Select the desired time slot
      // Time slots in BalleJaune might be in format like "08:30-10:00"
      const timeSlotFound = await this.page.evaluate((targetTimeSlot) => {
        const timeSlots = Array.from(document.querySelectorAll('[data-time], .time-slot'));
        const matchingSlot = timeSlots.find(slot => {
          const text = slot.textContent;
          return text?.includes(targetTimeSlot) || text?.includes(targetTimeSlot.replace('-', ' - '));
        });
        
        if (matchingSlot) {
          (matchingSlot as HTMLElement).click();
          return true;
        }
        return false;
      }, timeSlot);

      if (timeSlotFound) {
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to select date and time:', error);
      return false;
    }
  }

  async selectCourt(courtName: string): Promise<boolean> {
    if (!this.page) throw new Error('Browser not initialized');

    try {
      // Wait for court selection interface
      await this.page.waitForSelector('[data-court], .court-selector, select[name*="court"]', { timeout: 5000 });

      // Find and select matching court (Court 4, Court 5, Court 7)
      const courtSelected = await this.page.evaluate((targetCourt) => {
        const courts = Array.from(document.querySelectorAll('[data-court], .court-option'));
        const matchingCourt = courts.find(court => {
          const text = court.textContent;
          return text?.includes(targetCourt) || text?.includes(targetCourt.replace('Court ', ''));
        });
        
        if (matchingCourt) {
          (matchingCourt as HTMLElement).click();
          return true;
        }
        return false;
      }, courtName);

      if (courtSelected) {
        return true;
      }

      return false;
    } catch (error) {
      console.error('Failed to select court:', error);
      return false;
    }
  }

  async confirmBooking(): Promise<BookingResult> {
    if (!this.page) throw new Error('Browser not initialized');

    try {
      // Look for booking confirmation button
      const confirmSelectors = [
        'button:contains("Réserver")',
        'button:contains("Confirmer")', 
        'input[value*="Réserver"]',
        'button[type="submit"]'
      ];

      for (const selector of confirmSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 3000 });
          await this.page.click(selector);
          break;
        } catch (e) {
          continue;
        }
      }

      // Wait for confirmation or error message
      await new Promise(resolve => setTimeout(resolve, 3000));

      const result = await this.page.evaluate(() => {
        // Look for success indicators
        if (document.body.innerText.includes('réservation confirmée') ||
            document.body.innerText.includes('réservé') ||
            document.body.innerText.includes('succès')) {
          return { success: true, message: 'Booking confirmed successfully' };
        }
        
        // Look for error indicators
        if (document.body.innerText.includes('erreur') ||
            document.body.innerText.includes('indisponible') ||
            document.body.innerText.includes('complet')) {
          return { success: false, message: 'Booking failed - slot unavailable or error occurred' };
        }

        return { success: false, message: 'Unable to determine booking status' };
      });

      return result as BookingResult;
    } catch (error) {
      return { success: false, message: `Booking confirmation failed: ${error}` };
    }
  }

  async makeBooking(request: BookingRequest): Promise<BookingResult> {
    try {
      await this.initialize();

      // Step 1: Login
      console.log('Attempting login...');
      const loginSuccess = await this.login(request.username, request.password);
      if (!loginSuccess) {
        return { success: false, message: 'Login failed' };
      }

      // Step 2: Navigate to booking page
      console.log('Navigating to booking page...');
      const navSuccess = await this.navigateToBooking();
      if (!navSuccess) {
        return { success: false, message: 'Failed to access booking page' };
      }

      // Step 3: Select date and time
      console.log(`Selecting date ${request.date} and time ${request.timeSlot}...`);
      const dateTimeSuccess = await this.selectDateAndTime(request.date, request.timeSlot);
      if (!dateTimeSuccess) {
        return { success: false, message: 'Failed to select date/time' };
      }

      // Step 4: Select court
      console.log(`Selecting court ${request.court}...`);
      const courtSuccess = await this.selectCourt(request.court);
      if (!courtSuccess) {
        return { success: false, message: 'Failed to select court' };
      }

      // Step 5: Confirm booking
      console.log('Confirming booking...');
      const result = await this.confirmBooking();

      return result;
    } catch (error) {
      return { success: false, message: `Booking process failed: ${error}` };
    } finally {
      await this.cleanup();
    }
  }

  async fetchDashboardData(username: string, password: string): Promise<{
    bookings: Array<{
      playerName: string;
      court: string;
      timeSlot: string;
      date: string;
    }>;
    availableSlots: Array<{
      court: string;
      timeSlot: string;
      date: string;
    }>;
  }> {
    if (!this.page) throw new Error('Browser not initialized');

    try {
      // Login first
      const loginSuccess = await this.login(username, password);
      if (!loginSuccess) {
        throw new Error('Failed to login to BalleJaune');
      }

      // Navigate to planning/reservation page to see dashboard
      await this.page.goto('https://ballejaune.com/club/bandol/planning', { 
        waitUntil: 'networkidle2' 
      });

      // Wait for the planning page to load
      await this.page.waitForSelector('table, .planning, .reservation-grid, .calendar', { timeout: 10000 });

      // Extract booking data from the page
      const dashboardData = await this.page.evaluate(() => {
        const bookings: Array<{
          playerName: string;
          court: string;
          timeSlot: string;
          date: string;
        }> = [];

        const availableSlots: Array<{
          court: string;
          timeSlot: string;
          date: string;
        }> = [];

        // Look for booking entries in various possible formats
        const bookingElements = document.querySelectorAll(
          '.reservation-item, .booking-slot, tr[data-time], .time-slot, .court-booking'
        );

        bookingElements.forEach(element => {
          const textContent = element.textContent || '';
          
          // Try to extract player name, court, time from the element
          const courtMatch = textContent.match(/court\s*(\d+)/i);
          const timeMatch = textContent.match(/(\d{1,2}[h:]\d{0,2})-?(\d{1,2}[h:]\d{0,2})/i);
          
          // Look for names (assuming French names format)
          const nameMatch = textContent.match(/([A-Z][a-z]+\s+[A-Z][a-z]+)/);
          
          if (courtMatch && timeMatch && nameMatch) {
            bookings.push({
              playerName: nameMatch[1],
              court: `Court ${courtMatch[1]}`,
              timeSlot: `${timeMatch[1]}-${timeMatch[2]}`,
              date: new Date().toISOString().split('T')[0] // Today for now
            });
          } else if (courtMatch && timeMatch && textContent.toLowerCase().includes('libre')) {
            // Available slot
            availableSlots.push({
              court: `Court ${courtMatch[1]}`,
              timeSlot: `${timeMatch[1]}-${timeMatch[2]}`,
              date: new Date().toISOString().split('T')[0]
            });
          }
        });

        // If no structured data found, try to parse table format
        if (bookings.length === 0) {
          const tables = document.querySelectorAll('table');
          tables.forEach(table => {
            const rows = table.querySelectorAll('tr');
            rows.forEach(row => {
              const cells = row.querySelectorAll('td, th');
              if (cells.length >= 3) {
                const cellTexts = Array.from(cells).map(cell => cell.textContent?.trim() || '');
                
                // Look for booking patterns in table rows
                cellTexts.forEach((text, index) => {
                  if (text.includes('Court') && index < cellTexts.length - 2) {
                    const playerName = cellTexts[index + 1];
                    const timeSlot = cellTexts[index + 2];
                    
                    if (playerName && timeSlot && !playerName.toLowerCase().includes('libre')) {
                      bookings.push({
                        playerName,
                        court: text,
                        timeSlot,
                        date: new Date().toISOString().split('T')[0]
                      });
                    }
                  }
                });
              }
            });
          });
        }

        return { bookings, availableSlots };
      });

      return dashboardData;

    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      throw error;
    }
  }

  async cleanup(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }

  // Method to check availability without booking
  async checkAvailability(date: string, timeSlot: string, username: string, password: string): Promise<{ available: boolean; courts: string[] }> {
    try {
      await this.initialize();
      
      const loginSuccess = await this.login(username, password);
      if (!loginSuccess) {
        throw new Error('Login failed');
      }

      await this.navigateToBooking();
      await this.selectDateAndTime(date, timeSlot);

      // Check which courts are available
      const availableCourts = await this.page!.$$eval('[data-court]:not(.disabled), .court-option:not(.unavailable)', 
        elements => elements.map(el => el.textContent?.trim()).filter(Boolean)
      ) as string[];

      return {
        available: availableCourts.length > 0,
        courts: availableCourts
      };
    } catch (error) {
      return { available: false, courts: [] };
    } finally {
      await this.cleanup();
    }
  }
}