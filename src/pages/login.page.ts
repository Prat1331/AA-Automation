import { Page, Locator } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly email: Locator;
  readonly password: Locator;
  readonly signInBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.email = page.locator('input[type="email"], input[name="username"], input[placeholder*="Email"]');
    this.password = page.locator('input[type="password"], input[name="password"]');
    this.signInBtn = page.locator('button:has-text("Sign In"), button:has-text("Sign in"), button:has-text("Log in")');
  }

  async goto() {
    await this.page.goto('/');
  }

  async login(username: string, password: string) {
    await this.email.waitFor({ state: 'visible' });
    await this.email.fill(username);
    await this.password.fill(password);
    await Promise.all([
      this.page.waitForNavigation({ waitUntil: 'networkidle' }),
      this.signInBtn.click()
    ]);
    // ensure left nav visible
    await this.page.locator('nav >> text=Automation').waitFor({ state: 'visible' });
  }
}
