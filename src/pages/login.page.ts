// src/pages/login.page.ts
import { Page, Locator, expect } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

export class LoginPage {
  readonly page: Page;
  readonly email: Locator;
  readonly password: Locator;
  readonly signInBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    // broad/safe locators — adjust if your page differs
    this.email = page.locator('input[type="email"], input[name="username"], input[placeholder*="Email"]');
    this.password = page.locator('input[type="password"], input[name="password"]');
    this.signInBtn = page.locator('button:has-text("Sign In"), button:has-text("Sign in"), button:has-text("Log in"), button:has-text("Log In")');
  }

  async goto() {
    await this.page.goto(process.env.BASE_URL || '/');
    // ensure login form visible (or some landing element)
    await this.email.waitFor({ state: 'visible', timeout: 15000 });
  }

  async login(username: string, password: string) {
    // fill credentials
    await this.email.fill(username);
    await this.password.fill(password);

    // click sign in — do NOT wait for "navigation" which may never happen
    await this.signInBtn.click();

    // wait for a reliable post-login element — adjust the selector to a UI element present after login
    // Common candidate: left navigation containing 'Automation' or the user avatar
    const postLoginLocator = this.page.locator('nav >> text=Automation').first();

    // Wait up to 30s for post-login UI to appear
    await postLoginLocator.waitFor({ state: 'visible', timeout: 30000 });

    // optional assertion
    await expect(postLoginLocator).toBeVisible();
  }
}
