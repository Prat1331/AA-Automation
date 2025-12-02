// src/pages/login.page.ts
import { Page, expect } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

export class LoginPage {
  readonly page: Page;
  constructor(page: Page) { this.page = page; }

  async goto() {
    await this.page.goto(process.env.BASE_URL || '', { waitUntil: 'domcontentloaded' });
  }

  async login(username: string, password: string) {
    // Prefer the most specific selector available on the page.
    const usernameSelectorCandidates = [
      'input[name="username"]',
      'input[id*="username"]',
      'input[placeholder*="Username"]',
      'input[placeholder*="Email"]',
      'input[type="email"]'
    ];

    let usernameLocator = null;
    for (const sel of usernameSelectorCandidates) {
      const loc = this.page.locator(sel);
      if (await loc.count() > 0) { usernameLocator = loc.first(); break; }
    }
    if (!usernameLocator) throw new Error('Username input not found.');

    const passwordLocator = this.page.locator('input[name="password"], input[type="password"], input[id*="password"]').first();
    const signInBtn = this.page.locator('button:has-text("Sign In"), button:has-text("Sign in"), button:has-text("Log in")').first();

    // Wait and fill username
    await usernameLocator.waitFor({ state: 'visible', timeout: 15000 });
    await usernameLocator.click({ force: true });
    await usernameLocator.fill('');                    // clear
    await usernameLocator.fill(username);              // fill full username
    // verify it filled
    const val = await usernameLocator.inputValue();
    if (!val || !val.includes(username.split('@')[0])) {
      // fallback: type slowly if fill was unreliable
      await usernameLocator.fill('');
      await usernameLocator.type(username, { delay: 50 });
    }

    // Fill password
    await passwordLocator.waitFor({ state: 'visible', timeout: 15000 });
    await passwordLocator.fill('');
    await passwordLocator.fill(password);

    // wait until sign-in button is enabled
    await expect(signInBtn).toBeVisible({ timeout: 10000 });
    await expect(signInBtn).toBeEnabled({ timeout: 10000 });

    // Click sign in and wait for post-login UI (or error)
    await Promise.all([
      this.page.waitForResponse(resp => resp.url().includes('/auth') || resp.status() >= 200, { timeout: 20000 }).catch(() => {}),
      signInBtn.click()
    ]);

    // Wait for some dashboard indicator, or detect failure message
    const loginError = this.page.locator('text=Either your username or your password is incorrect, text=Code: UM1110, .error, .alert');
    const dashboardIndicator = this.page.locator('text=Automation, text=Bots, nav >> text=Automation').first();

    // Wait either for dashboard or for error
    const ok = await Promise.race([
      dashboardIndicator.waitFor({ state: 'visible', timeout: 15000 }).then(() => true).catch(() => false),
      loginError.waitFor({ state: 'visible', timeout: 15000 }).then(() => false).catch(() => false)
    ]);

    if (!ok) throw new Error('Login failed or timed out. Check credentials or page flow.');
    if (await loginError.isVisible().catch(() => false)) throw new Error('Login failed: incorrect username/password.');
  }
}
