import { Page } from '@playwright/test';

export class BasePage {
  readonly page: Page;
  constructor(page: Page) { this.page = page; }

  async goto(url?: string) {
    const targetUrl = url ?? process.env.AA_BASE_URL;
    if (!targetUrl) {
      throw new Error('Provide a URL or set AA_BASE_URL to navigate');
    }
    await this.page.goto(targetUrl);
  }

  async click(selector: string) {
    await this.page.click(selector);
  }

  async fill(selector: string, text: string) {
    await this.page.fill(selector, text);
  }

  async waitForVisible(selector: string) {
    await this.page.waitForSelector(selector, { state: 'visible' });
  }
}
