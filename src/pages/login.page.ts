// src/pages/login.page.ts
import { Page, Locator, expect } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

/**
 * Robust Playwright Login Page for Automation Anywhere Community Edition
 *
 * - Uses a combination of visible-input fallback + robust fill (verify + set native value + dispatch events)
 * - Saves debug artifacts (screenshot + html) if it cannot find inputs
 * - Expects credentials in process.env.USERNAME and process.env.PASSWORD
 */

async function robustFill(
  page: Page,
  locator: Locator,
  value: string,
  timeout = 15000
) {
  // wait visible and focus
  await locator.waitFor({ state: 'visible', timeout }).catch(() => {
    /* ignore, caller handles missing locator */
  });
  await locator.click({ force: true }).catch(() => {});
  await locator.fill('').catch(() => {});

  // First attempt standard fill
  await locator.fill(value).catch(() => {});

  // verify actual value
  let actual = await locator.inputValue().catch(() => '');
  if (actual !== value) {
    // Try typing slowly
    await locator.fill('').catch(() => {});
    await locator.type(value, { delay: 50 }).catch(() => {});

    actual = await locator.inputValue().catch(() => '');
    if (actual !== value) {
      // Last resort: set native .value and dispatch input/change events so SPA frameworks pick it up
      // Build a stable selector for the element
      const selector = await locator.evaluate((node: Element) => {
        const el = node as HTMLElement;
        if ((el as HTMLInputElement).id) return `#${(el as HTMLInputElement).id}`;
        if ((el as HTMLInputElement).name)
          return `input[name="${(el as HTMLInputElement).getAttribute('name')}"]`;
        if (el.getAttribute && el.getAttribute('placeholder'))
          return `input[placeholder="${el.getAttribute('placeholder')}"]`;
        // fallback to nth visible input in page
        return null;
      });

      if (selector) {
        await page.evaluate(
          ({ sel, val }) => {
            const e = document.querySelector(sel) as HTMLInputElement | null;
            if (!e) return;
            e.focus();
            e.value = val;
            // frameworks often listen to these events
            e.dispatchEvent(new Event('input', { bubbles: true }));
            e.dispatchEvent(new Event('change', { bubbles: true }));
          },
          { sel: selector, val: value }
        );
      } else {
        // If no stable selector available, try direct DOM reference via locator.evaluate
        await locator.evaluate((el: HTMLInputElement, val: string) => {
          el.focus();
          el.value = val;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }, value).catch(() => {});
      }
    }
  }
}

export class LoginPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    // Prefer explicit login route
    const url = process.env.BASE_URL || 'https://community.cloud.automationanywhere.digital/#/auth/login';
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    // Give SPA a moment to begin rendering
    await this.page.waitForTimeout(1000);
  }

  /**
   * Attempts to log in using several fallbacks:
   *  - Waits for any visible input to appear (since the page is client-rendered)
   *  - Uses robustFill to ensure the full value lands in the input (handles SPA interception)
   *  - Clicks the login button and waits for success or explicit error
   */
  async login(username: string, password: string) {
    // Wait for at least one visible input (login form is rendered client-side)
    const firstVisibleInput = await this.page.waitForSelector('input:visible', { timeout: 30000 }).catch(() => null);

    if (!firstVisibleInput) {
      // Save debug artifacts for inspection and fail
      const filePrefix = `debug-login-${Date.now()}`;
      await this.page.screenshot({ path: `${filePrefix}.png`, fullPage: true }).catch(() => {});
      const html = await this.page.content();
      const fs = await import('fs');
      try { fs.writeFileSync(`${filePrefix}.html`, html); } catch (e) { /* ignore */ }
      throw new Error(`Login page did not render inputs. Debug saved: ${filePrefix}.png / ${filePrefix}.html`);
    }

    // Collect visible inputs and decide username/password locators
    const visibleInputs = this.page.locator('input:visible');
    const count = await visibleInputs.count().catch(() => 0);

    let usernameLocator: Locator | null = null;
    let passwordLocator: Locator | null = null;

    // Preferred: find input with name/email attributes
    const tryName = async () => {
      const byNameUser = this.page.locator('input[name="username"], input[name="email"], input[type="email"]').first();
      if (await byNameUser.count() > 0) usernameLocator = byNameUser;
      const byNamePass = this.page.locator('input[name="password"], input[type="password"]').first();
      if (await byNamePass.count() > 0) passwordLocator = byNamePass;
    };

    await tryName();

    // If those weren't found, fallback to first two visible inputs
    if (!usernameLocator) {
      if (count >= 1) usernameLocator = visibleInputs.nth(0);
    }
    if (!passwordLocator) {
      if (count >= 2) passwordLocator = visibleInputs.nth(1);
      else {
        // try searching for password input specifically
        const passCandidate = this.page.locator('input[type="password"], input[name*="pass"]').first();
        if (await passCandidate.count() > 0) passwordLocator = passCandidate;
      }
    }

    if (!usernameLocator || !passwordLocator) {
      // save debug artifacts and fail
      const filePrefix = `debug-login-${Date.now()}`;
      await this.page.screenshot({ path: `${filePrefix}.png`, fullPage: true }).catch(() => {});
      const html = await this.page.content();
      const fs = await import('fs');
      try { fs.writeFileSync(`${filePrefix}.html`, html); } catch (e) {}
      throw new Error(`Could not determine username/password inputs. Debug saved: ${filePrefix}.png / ${filePrefix}.html`);
    }

    // Fill username & password using robust helper
    await robustFill(this.page, usernameLocator, username);
    await robustFill(this.page, passwordLocator, password);

    // Try pressing Enter on password field first (works in many forms)
    try {
      await passwordLocator.press('Enter');
    } catch (e) {
      // fallback to clicking login button
      const loginBtn = this.page.locator('button:has-text("Sign In"), button:has-text("Sign in"), button:has-text("Log in"), button:has-text("Log In")').first();
      await expect(loginBtn).toBeVisible({ timeout: 10000 });
      await expect(loginBtn).toBeEnabled({ timeout: 10000 });
      await loginBtn.click();
    }

    // Wait for either dashboard or explicit error
    const dashboardIndicator = this.page.locator('text=Automation, text=Bots, nav >> text=Automation').first();
    const loginError = this.page.locator('text=Either your username or your password is incorrect, text=Code: UM1110, .error, .alert');

    const result = await Promise.race([
      dashboardIndicator.waitFor({ state: 'visible', timeout: 30000 }).then(() => 'ok').catch(() => null),
      loginError.waitFor({ state: 'visible', timeout: 30000 }).then(() => 'error').catch(() => null)
    ]);

    if (result === 'error') {
      throw new Error('Login failed: incorrect username/password.');
    }
    if (!result) {
      // Save debug artifacts to help troubleshoot timing/DOM issues
      const filePrefix = `debug-login-${Date.now()}`;
      await this.page.screenshot({ path: `${filePrefix}.png`, fullPage: true }).catch(() => {});
      const html = await this.page.content();
      const fs = await import('fs');
      try { fs.writeFileSync(`${filePrefix}.html`, html); } catch (e) {}
      throw new Error(`Login timed out: no dashboard or error detected. Debug saved: ${filePrefix}.png / ${filePrefix}.html`);
    }

    // Confirm dashboard indicator visible
    await expect(dashboardIndicator).toBeVisible({ timeout: 10000 });
  }
}
