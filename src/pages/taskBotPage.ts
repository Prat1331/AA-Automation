import { Page } from '@playwright/test';
import { BasePage } from './basePage';

export class TaskBotPage extends BasePage {
  nameInput = 'input[placeholder="Name"]';
  createBtn = 'button:has-text("Create")';
  actionsSearch = 'input[placeholder="Search Actions"]';
  messageBoxItem = 'div:has-text("Message Box")';
  addActionBtn = 'button:has-text("Add")';
  saveBtn = 'button:has-text("Save")';
  successToast = 'text=Task created successfully';

  constructor(page: Page) { super(page); }

  async createMessageBoxTask(name: string, messageText: string) {
    await this.waitForVisible(this.nameInput);
    await this.fill(this.nameInput, name);
    await this.click(this.createBtn);
    // search and add Message Box
    await this.waitForVisible(this.actionsSearch);
    await this.fill(this.actionsSearch, 'Message Box');
    await this.page.dblclick(this.messageBoxItem);
    // verify right panel fields
    await this.waitForVisible('textarea[placeholder="Message"]');
    await this.fill('textarea[placeholder="Message"]', messageText);
    await this.click(this.saveBtn);
    await this.page.waitForSelector(this.successToast, { timeout: 10_000 });
  }
}
