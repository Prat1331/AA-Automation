import { Page } from '@playwright/test';
import { BasePage } from './basePage';

export class AutomationMenuPage extends BasePage {
  createDropdown = 'button:has-text("Create")';
  taskBotOption = 'li:has-text("Task Bot")';
  formOption = 'li:has-text("Form")';

  constructor(page: Page) { super(page); }

  async openCreateTaskBot() {
    await this.click(this.createDropdown);
    await this.click(this.taskBotOption);
  }
  async openCreateForm() {
    await this.click(this.createDropdown);
    await this.click(this.formOption);
  }
}
