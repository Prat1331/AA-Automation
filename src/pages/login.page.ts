// src/pages/login.page.ts
import { Page, expect } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

export class LoginPage {
  readonly page: Page;
  constructor(page: Page) { this.page = page; }

  async goto() {
    const url = process.env.BASE_URL || 'https://community.cloud.automationanywhere.digital/#/auth/login';
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    // Give SPA JS a little time to start rendering
    await this.page.waitForTimeout(1000);
  }

  async login(username: string, password: string) {
    // Wait for any visible input (username field is client-rendered)
    const anyInput = await this.page.waitForSelector('input:visible', { timeout: 30000 }).catch(() => null);

    if (!anyInput) {
      // Save debug artifacts
      const filePrefix = `debug-login-${Date.now()}`;
      await this.page.screenshot({ path: `${filePrefix}.png`, fullPage: true }).catch(()=>{});
      const html = await this.page.content();
      const fs = await import('fs');
      try { fs.writeFileSync(`${filePrefix}.html`, html); } catch (e) {}
      throw new Error(`No visible input found. Debug saved: ${filePrefix}.png / ${filePrefix}.html`);
    }

    // Fill first two visible inputs: username then password
    const visibleInputs = this.page.locator('input:visible');
    const cnt = await visibleInputs.count();
    if (cnt < 2) {
      // still fallback: try any input selectors
      await anyInput.fill(username);
      // try to find password afterwards
      const pass = this.page.locator('input[type="password"], input[name*="pass"]').first();
      await pass.waitFor({ state: 'visible', timeout: 5000 });
      await pass.fill(password);
    } else {
      await visibleInputs.nth(0).click({ force: true });
      await visibleInputs.nth(0).fill('');
      await visibleInputs.nth(0).type(username, { delay: 40 });

      await visibleInputs.nth(1).click({ force: true });
      await visibleInputs.nth(1).fill('');
      await visibleInputs.nth(1).type(password, { delay: 40 });
    }

    // Click the primary login button (robust match)
    const loginBtn = this.page.locator('button:has-text("Sign In"), button:has-text("Sign in"), button:has-text("Log in"), button:has-text("Log In")').first();
    await expect(loginBtn).toBeVisible({ timeout: 10000 });
    await expect(loginBtn).toBeEnabled({ timeout: 10000 });
    await loginBtn.click();

    // wait for dashboard or explicit error
    const dashboard = this.page.locator('text=Automation, text=Bots').first();
    const loginError = this.page.locator('text=Either your username or your password is incorrect, text=Code: UM1110');

    const result = await Promise.race([
      dashboard.waitFor({ state: 'visible', timeout: 20000 }).then(()=> 'ok').catch(()=> null),
      loginError.waitFor({ state: 'visible', timeout: 20000 }).then(()=> 'error').catch(()=> null)
    ]);

    if (result === 'error') throw new Error('Login failed: incorrect username/password.');
    if (!result) throw new Error('Login timed out: no dashboard or error detected.');
  }
}
