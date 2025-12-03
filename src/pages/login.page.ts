import { Page } from '@playwright/test';
import { BasePage } from './basePage';

export class LoginPage extends BasePage {
  username = 'input[name="username"]';
  password = 'input[name="password"]';
  signInBtn = 'button:has-text("Sign In")';

  constructor(page: Page) { super(page); }

  async login(username: string, password: string) {
    const baseUrl = process.env.AA_BASE_URL;
    if (!baseUrl) {
      throw new Error('AA_BASE_URL must be set to run login flows');
    }

    await this.goto(baseUrl);
    await this.waitForVisible(this.username);
    await this.fill(this.username, username);
    await this.fill(this.password, password);
    await this.click(this.signInBtn);
    // wait for landing page element
    await this.page.waitForSelector('nav >> text=Automation', { timeout: 15000 });
  }
}
