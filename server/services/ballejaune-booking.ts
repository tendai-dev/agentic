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
      headless: false, // Set to true for production
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1366, height: 768 });
  }

  async login(username: string, password: string): Promise<boolean> {
    if (!this.page) throw new Error('Browser not initialized');

    try {
      // Navigate to the club's BalleJaune page
      await this.page.goto('https://ballejaune.com/club/bandol', { 
        waitUntil: 'networkidle2' 
      });

      // Handle cookie consent if present
      try {
        await this.page.waitForSelector('button:contains("OK")', { timeout: 3000 });
        await this.page.click('button:contains("OK")');
      } catch (e) {
        // Cookie banner might not be present
      }

      // Look for login form fields
      await this.page.waitForSelector('input[placeholder*="Identifiant"], input[name*="login"], input[type="text"]', { timeout: 10000 });
      await this.page.waitForSelector('input[placeholder*="Mot de passe"], input[name*="password"], input[type="password"]', { timeout: 10000 });

      // Fill in the login credentials
      // Using the French labels we observed: "Identifiant" and "Mot de passe"
      await this.page.type('input[placeholder*="Identifiant"], input[name*="login"], input[type="text"]', username);
      await this.page.type('input[placeholder*="Mot de passe"], input[name*="password"], input[type="password"]', password);

      // Submit the login form
      await this.page.click('button:contains("Se connecter"), input[type="submit"], button[type="submit"]');
      
      // Wait for navigation after login
      await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 });

      // Check if login was successful by looking for post-login elements
      const isLoggedIn = await this.page.evaluate(() => {
        // Look for elements that indicate successful login
        return !document.querySelector('input[type="password"]') && 
               !!(document.querySelector('[href*="reservation"]') || 
                document.querySelector('[href*="planning"]') ||
                document.body.innerText.includes('réservation') ||
                document.body.innerText.includes('planning'));
      });

      return isLoggedIn;
    } catch (error) {
      console.error('Login failed:', error);
      return false;
    }
  }

  async navigateToBooking(): Promise<boolean> {
    if (!this.page) throw new Error('Browser not initialized');

    try {
      // Look for booking/reservation links
      const bookingSelectors = [
        'a[href*="reservation"]',
        'a[href*="planning"]',
        'a:contains("réservation")',
        'a:contains("planning")',
        'a:contains("Plannings")'
      ];

      for (const selector of bookingSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 3000 });
          await this.page.click(selector);
          await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 });
          return true;
        } catch (e) {
          continue;
        }
      }

      // If no direct link found, try to navigate to reservation URL
      await this.page.goto('https://ballejaune.com/reservation', { waitUntil: 'networkidle2' });
      return true;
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