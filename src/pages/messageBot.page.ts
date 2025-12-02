import { Page, Locator, expect } from '@playwright/test';

export class MessageBotPage {
  readonly page: Page;
  readonly nameInput: Locator;
  readonly descInput: Locator;
  readonly createEditBtn: Locator;
  readonly actionsSearch: Locator;
  readonly flowCanvas: Locator;
  readonly actionDetailsPanel: Locator;
  readonly saveBtn: Locator;

  constructor(page: Page) {
    this.page = page;
    this.nameInput = page.locator('input[name="name"], input[placeholder*="Name"]');
    this.descInput = page.locator('textarea[name="description"], textarea[placeholder*="Description"]');
    this.createEditBtn = page.locator('button:has-text("Create & edit"), button:has-text("Create & Edit")');
    this.actionsSearch = page.locator('div[aria-label="Actions"] input[type="search"], input[placeholder*="Search actions"]');
    this.flowCanvas = page.locator('div[role="main"] >> text=Start').first();
    this.actionDetailsPanel = page.locator('text=Action details, Panel, Action details').first();
    this.saveBtn = page.locator('button:has-text("Save")');
  }

  async fillAndCreate(name: string, desc: string) {
    await this.nameInput.waitFor({ state: 'visible' });
    await this.nameInput.fill(name);
    if (await this.descInput.count() > 0) await this.descInput.fill(desc);
    await Promise.all([
      this.page.waitForNavigation({ waitUntil: 'networkidle' }).catch(() => {}),
      this.createEditBtn.click()
    ]);
    // Editor load
    await this.page.locator('text=Start').waitFor({ state: 'visible' });
  }

  async addMessageBox() {
    // search action
    await this.actionsSearch.fill('Message Box');
    // wait for search results to appear, then double click on the item
    const messageBoxItem = this.page.locator('text=Message Box').filter({ hasText: 'Message Box' }).first();
    await messageBoxItem.waitFor({ state: 'visible' });
    // double click to add
    await messageBoxItem.dblclick();
    // confirm that a block appears on canvas
    const block = this.page.locator('div[role="main"] >> text=Message Box').first();
    await block.waitFor({ state: 'visible' });
    await block.click();
    // now the Action details should show
    await expect(this.page.locator('text=Action details')).toBeVisible();
  }

  async verifyAndFillProperties(title: string, message: string) {
    // Title field & Message field selectors: try common ones
    const titleField = this.page.locator('label:has-text("Title")').locator('..').locator('input, textarea').first();
    const messageField = this.page.locator('label:has-text("Message")').locator('..').locator('textarea, input').first();

    if (await titleField.count() > 0) {
      await titleField.waitFor({ state: 'visible' });
      await titleField.fill(title);
      await expect(titleField).toHaveValue(title);
    }

    if (await messageField.count() > 0) {
      await messageField.waitFor({ state: 'visible' });
      await messageField.fill(message);
      await expect(messageField).toHaveValue(message);
    }
  }

  async saveBot() {
    await this.saveBtn.waitFor({ state: 'visible' });
    await Promise.all([
      this.page.waitForResponse(resp => resp.status() >= 200 && resp.status() < 400),
      this.saveBtn.click()
    ]);
    // wait for success toast
    await this.page.locator('text=Bot saved successfully, text=Saved successfully, text=Saved').first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  }
}
