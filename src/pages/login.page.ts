// src/pages/login.page.ts
import { Page, expect } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

export class LoginPage {
  readonly page: Page;
  constructor(page: Page) { this.page = page; }

  async goto() {
    const url = process.env.BASE_URL || '';
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    await this.page.waitForLoadState('domcontentloaded');
  }

  // Try many fallbacks to find username input
  private async findUsernameLocator() {
    const candidates = [
      // Accessible label (best)
      () => this.page.getByLabel('Username').first(),
      () => this.page.getByLabel('Email').first(),
      // explicit attributes
      () => this.page.locator('input[name="username"]').first(),
      () => this.page.locator('input[id*="username"]').first(),
      () => this.page.locator('input[placeholder*="Username"]').first(),
      () => this.page.locator('input[placeholder*="Email"]').first(),
      () => this.page.locator('input[type="email"]').first(),
      // last resort: first text-like input in the login form
      () => this.page.locator('form input[type="text"], form input[type="email"], form input:not([type])').first()
    ];

    for (const fn of candidates) {
      try {
        const loc = fn();
        if (await loc.count() > 0) return loc;
      } catch (e) {
        // ignore
      }
    }
    return null;
  }

  async login(username: string, password: string) {
    const usernameLoc = await this.findUsernameLocator();
    if (!usernameLoc) {
      // save artifact for debugging
      const filePrefix = `debug-login-${Date.now()}`;
      await this.page.screenshot({ path: `${filePrefix}.png`, fullPage: true }).catch(()=>{});
      const html = await this.page.content();
      // write html to file (Node fs)
      const fs = await import('fs');
      try { fs.writeFileSync(`${filePrefix}.html`, html); } catch (e) {}
      throw new Error(`Username input not found. Screenshot & HTML saved as ${filePrefix}.png / ${filePrefix}.html`);
    }

    const passwordLoc = this.page.locator('input[name="password"], input[type="password"], input[id*="password"]').first();
    const signInBtn = this.page.locator('button:has-text("Sign In"), button:has-text("Sign in"), button:has-text("Log in"), button:has-text("Log In")').first();

    // ensure visible then fill
    await usernameLoc.waitFor({ state: 'visible', timeout: 15000 });
    await usernameLoc.click({ force: true });
    await usernameLoc.fill('');
    await usernameLoc.type(username, { delay: 30 });

    await passwordLoc.waitFor({ state: 'visible', timeout: 15000 });
    await passwordLoc.fill('');
    await passwordLoc.type(password, { delay: 30 });

    await expect(signInBtn).toBeVisible({ timeout: 10000 });
    await expect(signInBtn).toBeEnabled({ timeout: 10000 });

    await signInBtn.click();

    // Wait for either success or failure message
    const dashboardIndicator = this.page.locator('text=Automation, text=Bots, nav >> text=Automation').first();
    const loginError = this.page.locator('text=Either your username or your password is incorrect, text=Code: UM1110, .error, .alert');

    // Wait for either one to appear (30s)
    const result = await Promise.race([
      dashboardIndicator.waitFor({ state: 'visible', timeout: 30000 }).then(() => 'ok').catch(()=>null),
      loginError.waitFor({ state: 'visible', timeout: 30000 }).then(() => 'error').catch(()=>null),
    ]);

    if (result === 'error') throw new Error('Login failed: incorrect username/password.');
    if (!result) throw new Error('Login timeout: no dashboard or error detected after sign-in.');
  }
}
