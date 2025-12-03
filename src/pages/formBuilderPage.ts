import { Page } from '@playwright/test';
import { BasePage } from './basePage';
import path from 'path';

export class FormBuilderPage extends BasePage {
  nameInput = 'input[placeholder="Name"]';
  createBtn = 'button:has-text("Create")';
  toolboxTextbox = 'div:has-text("Textbox")';
  toolboxFile = 'div:has-text("Select File")';
  canvas = '#form-canvas';
  saveBtn = 'button:has-text("Save")';
  successToast = 'text=Form saved successfully';

  constructor(page: Page) { super(page); }

  async createFormWithUpload(name: string, sampleFilePath: string) {
    await this.waitForVisible(this.nameInput);
    await this.fill(this.nameInput, name);
    await this.click(this.createBtn);

    // Drag and drop: use Playwright dragTo
    await this.page.dragAndDrop(this.toolboxTextbox, this.canvas);
    await this.page.dragAndDrop(this.toolboxFile, this.canvas);

    // Click the file element to open upload input and set file
    const fileInput = await this.page.$('input[type="file"]');
    if (!fileInput) throw new Error('file input not found');
    await fileInput.setInputFiles(path.resolve(sampleFilePath));

    // fill textbox
    await this.fill('input[placeholder="Enter text"]', 'Sample text');

    await this.click(this.saveBtn);
    await this.page.waitForSelector(this.successToast, { timeout: 10_000 });
  }
}
