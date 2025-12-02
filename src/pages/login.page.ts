import { Page, expect } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

export class LoginPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto() {
    // ALWAYS open explicit login page
    await this.page.goto("https://community.cloud.automationanywhere.digital/#/auth/login", {
      waitUntil: "domcontentloaded"
    });

    // Wait for JS SPA to load the login form
    await this.page.waitForSelector('text=Log in', { timeout: 20000 }).catch(() => {});
    await this.page.waitForTimeout(2000); // give JS time to render final UI
  }

  async login(username: string, password: string) {

    // Use roles & visible labels — MOST reliable for AA login page
    const usernameField = this.page.getByRole('textbox', { name: 'Username' });
    const passwordField = this.page.getByRole('textbox', { name: 'Password', exact: false });

    const loginButton = this.page.getByRole('button', { name: /log in/i });

    // Wait for fields
    await usernameField.waitFor({ state: 'visible', timeout: 15000 });

    // Fill username
    await usernameField.fill('');
    await usernameField.type(username, { delay: 50 });

    // Fill password
    await passwordField.fill('');
    await passwordField.type(password, { delay: 50 });

    // Click login
    await loginButton.click();

    // Wait for dashboard OR error
    const automationNav = this.page.getByText('Automation', { exact: false });
    const errorMessage = this.page.getByText('Either your username or your password is incorrect', { exact: false });

    const result = await Promise.race([
      automationNav.waitFor({ state: 'visible', timeout: 20000 }).then(() => 'ok').catch(() => null),
      errorMessage.waitFor({ state: 'visible', timeout: 20000 }).then(() => 'bad').catch(() => null)
    ]);

    if (result === 'bad') throw new Error("❌ Login failed: Incorrect username or password");
    if (!result) throw new Error("❌ Login timed out — Neither dashboard nor error detected");

    // Confirm logged in
    await expect(automationNav).toBeVisible();
  }
}
