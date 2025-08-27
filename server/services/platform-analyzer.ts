import puppeteer, { Browser, Page } from 'puppeteer';

export interface PlatformCapabilities {
  canBook: boolean;
  canCancel: boolean;
  canCheckAvailability: boolean;
  supportedTimeSlots: string[];
  availableCourts: string[];
  platformFeatures: {
    hasCalendar: boolean;
    hasCourtSelection: boolean;
    requiresAuth: boolean;
    hasTimeSlots: boolean;
  };
}

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  capabilities?: PlatformCapabilities;
  platformInfo?: {
    clubName?: string;
    location?: string;
    detectedLanguage?: string;
  };
}

export class PlatformAnalyzer {
  private browser: Browser | null = null;
  private page: Page | null = null;

  async initialize(): Promise<void> {
    this.browser = await puppeteer.launch({ 
      headless: true, // Keep headless for analysis
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-web-security']
    });
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1366, height: 768 });
    
    // Set user agent to appear more like a real browser
    await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
  }

  async testConnection(platformUrl: string, username: string, password: string): Promise<ConnectionTestResult> {
    try {
      await this.initialize();
      if (!this.page) throw new Error('Browser initialization failed');

      // Navigate to the platform
      await this.page.goto(platformUrl, { waitUntil: 'networkidle2', timeout: 30000 });

      // Handle cookie consent banners
      await this.handleCookieConsent();

      // Detect platform type and structure
      const platformInfo = await this.analyzePlatformStructure();

      // Attempt login
      const loginResult = await this.attemptLogin(username, password);
      if (!loginResult.success) {
        return {
          success: false,
          message: loginResult.message,
        };
      }

      // Analyze platform capabilities after login
      const capabilities = await this.analyzePlatformCapabilities();

      return {
        success: true,
        message: 'Successfully connected and analyzed platform',
        capabilities,
        platformInfo,
      };

    } catch (error) {
      return {
        success: false,
        message: `Connection test failed: ${error}`,
      };
    } finally {
      await this.cleanup();
    }
  }

  private async handleCookieConsent(): Promise<void> {
    if (!this.page) return;

    try {
      // Common cookie consent selectors
      const cookieSelectors = [
        'button:contains("OK")',
        'button:contains("Accept")',
        'button:contains("Accepter")',
        '[data-testid*="cookie"] button',
        '.cookie-consent button',
        '#cookie-consent button'
      ];

      for (const selector of cookieSelectors) {
        try {
          await this.page.waitForSelector(selector, { timeout: 2000 });
          await this.page.click(selector);
          await this.page.waitForTimeout(1000);
          break;
        } catch (e) {
          continue;
        }
      }
    } catch (error) {
      // Cookie consent might not be present
    }
  }

  private async analyzePlatformStructure() {
    if (!this.page) return {};

    return await this.page.evaluate(() => {
      // Detect club information
      const clubName = document.querySelector('h1, .club-name, [class*="title"]')?.textContent?.trim();
      
      // Detect language
      const lang = document.documentElement.lang || 
                  (document.body.innerText.includes('réservation') ? 'fr' : 'en');
      
      // Detect location info
      const locationInfo = Array.from(document.querySelectorAll('*'))
        .find(el => /\d{5}|\(\w{2}\)/.test(el.textContent || ''))?.textContent?.trim();

      return {
        clubName,
        location: locationInfo,
        detectedLanguage: lang,
      };
    });
  }

  private async attemptLogin(username: string, password: string): Promise<{success: boolean, message: string}> {
    if (!this.page) return { success: false, message: 'Page not initialized' };

    try {
      // Look for login form elements with multiple possible selectors
      const loginSelectors = {
        username: [
          'input[name*="login"]',
          'input[name*="username"]', 
          'input[name*="identifiant"]',
          'input[placeholder*="Identifiant"]',
          'input[placeholder*="Username"]',
          'input[type="text"]:first-of-type',
          'input[type="email"]'
        ],
        password: [
          'input[name*="password"]',
          'input[name*="mot"]', 
          'input[placeholder*="Mot de passe"]',
          'input[placeholder*="Password"]',
          'input[type="password"]'
        ],
        submit: [
          'button:contains("Se connecter")',
          'button:contains("Login")', 
          'button:contains("Sign In")',
          'input[type="submit"]',
          'button[type="submit"]',
          'form button:last-of-type'
        ]
      };

      // Find username field
      let usernameField = null;
      for (const selector of loginSelectors.username) {
        try {
          await this.page.waitForSelector(selector, { timeout: 3000 });
          usernameField = selector;
          break;
        } catch (e) {
          continue;
        }
      }

      if (!usernameField) {
        return { success: false, message: 'Could not find username field' };
      }

      // Find password field
      let passwordField = null;
      for (const selector of loginSelectors.password) {
        try {
          await this.page.waitForSelector(selector, { timeout: 1000 });
          passwordField = selector;
          break;
        } catch (e) {
          continue;
        }
      }

      if (!passwordField) {
        return { success: false, message: 'Could not find password field' };
      }

      // Clear and fill the fields
      await this.page.click(usernameField);
      await this.page.keyboard.down('Control');
      await this.page.keyboard.press('a');
      await this.page.keyboard.up('Control');
      await this.page.type(usernameField, username);

      await this.page.click(passwordField);
      await this.page.keyboard.down('Control');
      await this.page.keyboard.press('a');
      await this.page.keyboard.up('Control');
      await this.page.type(passwordField, password);

      // Find and click submit button
      let submitButton = null;
      for (const selector of loginSelectors.submit) {
        try {
          submitButton = await this.page.$(selector);
          if (submitButton) break;
        } catch (e) {
          continue;
        }
      }

      if (submitButton) {
        await submitButton.click();
      } else {
        // Try submitting the form with Enter key
        await this.page.keyboard.press('Enter');
      }

      // Wait for navigation or login result
      try {
        await this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 10000 });
      } catch (e) {
        // Navigation might not happen, check for error messages
      }

      // Check if login was successful
      const loginSuccess = await this.page.evaluate(() => {
        // Look for error indicators
        const errorIndicators = [
          'erreur', 'error', 'invalid', 'incorrect', 'échec', 'failed'
        ];
        
        const pageText = document.body.innerText.toLowerCase();
        const hasError = errorIndicators.some(indicator => pageText.includes(indicator));
        
        if (hasError) return false;

        // Look for successful login indicators
        const successIndicators = [
          'welcome', 'bienvenue', 'dashboard', 'tableau', 'reservation', 
          'réservation', 'planning', 'logout', 'déconnexion'
        ];
        
        return successIndicators.some(indicator => pageText.includes(indicator)) || 
               !document.querySelector('input[type="password"]'); // No more password field
      });

      if (loginSuccess) {
        return { success: true, message: 'Login successful' };
      } else {
        return { success: false, message: 'Login failed - check credentials' };
      }

    } catch (error) {
      return { success: false, message: `Login attempt failed: ${error}` };
    }
  }

  private async analyzePlatformCapabilities(): Promise<PlatformCapabilities> {
    if (!this.page) throw new Error('Page not initialized');

    return await this.page.evaluate(() => {
      const pageText = document.body.innerText.toLowerCase();
      const pageHTML = document.body.innerHTML.toLowerCase();

      // Analyze platform features
      const hasCalendar = !!(
        document.querySelector('[class*="calendar"]') ||
        document.querySelector('[data-date]') ||
        document.querySelector('input[type="date"]') ||
        pageHTML.includes('calendar')
      );

      const hasCourtSelection = !!(
        document.querySelector('[data-court]') ||
        document.querySelector('[class*="court"]') ||
        pageText.includes('court') ||
        pageText.includes('terrain')
      );

      const hasTimeSlots = !!(
        document.querySelector('[data-time]') ||
        document.querySelector('[class*="time"]') ||
        pageHTML.includes('time-slot') ||
        /\d{2}:\d{2}/.test(pageText)
      );

      // Detect available courts
      const courtElements = Array.from(document.querySelectorAll('*'))
        .filter(el => {
          const text = el.textContent || '';
          return /court\s*\d+|terrain\s*\d+/i.test(text);
        });

      const availableCourts = Array.from(new Set(
        courtElements.map(el => el.textContent?.match(/court\s*\d+|terrain\s*\d+/i)?.[0])
          .filter(Boolean)
          .map(court => court!.replace(/terrain/i, 'Court'))
      ));

      // Detect time slots
      const timeSlotPattern = /\d{2}:\d{2}[-\s]*(?:to|-|\s)\s*\d{2}:\d{2}/g;
      const timeSlots = Array.from(new Set(
        pageText.match(timeSlotPattern) || []
      )).slice(0, 10); // Limit to first 10 found

      // Determine capabilities
      const canBook = pageText.includes('réserver') || pageText.includes('book') || pageText.includes('reserve');
      const canCancel = pageText.includes('annuler') || pageText.includes('cancel') || pageText.includes('delete');
      const canCheckAvailability = hasCalendar && (hasTimeSlots || hasCourtSelection);

      return {
        canBook,
        canCancel,
        canCheckAvailability,
        supportedTimeSlots: timeSlots,
        availableCourts: availableCourts.length > 0 ? availableCourts : ['Court 1', 'Court 2', 'Court 3'],
        platformFeatures: {
          hasCalendar,
          hasCourtSelection,
          requiresAuth: true, // We just logged in
          hasTimeSlots,
        }
      };
    });
  }

  private async cleanup(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }
}