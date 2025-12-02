import { Page, Locator, expect } from '@playwright/test';

export class AutomationPage {
  readonly page: Page;
  readonly leftNavAutomation: Locator;
  readonly createDropdown: Locator;
  readonly createTaskBot: Locator;
  readonly folderList: Locator;
  readonly searchInput: Locator;

  constructor(page: Page) {
    this.page = page;
    this.leftNavAutomation = page.locator('nav >> text=Automation');
    this.createDropdown = page.locator('button:has-text("Create")');
    this.createTaskBot = page.locator('text=Task Bot');
    this.folderList = page.locator('div[role="tree"]'); // broad
    this.searchInput = page.locator('input[placeholder*="Search"], input[placeholder*="Search"]');
  }

  async openAutomation() {
    await this.leftNavAutomation.click();
    await this.page.waitForLoadState('networkidle');
    await expect(this.page.locator('h1:has-text("Automation")')).toBeVisible();
  }

  async clickCreateTaskBot() {
    await this.createDropdown.click();
    // wait for dropdown and then click Task Bot option
    await this.page.locator('role=menu').waitFor({ state: 'visible' }).catch(() => {});
    await this.page.locator('text=Task Bot').first().click();
  }

  async openFolder(folderName: string) {
    // find folder and click
    const folder = this.page.locator(`text=${folderName}`).first();
    await folder.waitFor({ state: 'visible' });
    await folder.click();
    // wait for folder's file table to show
    await this.page.locator('table').waitFor({ state: 'visible' });
  }
}
