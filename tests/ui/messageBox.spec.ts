import { test, expect } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

import { LoginPage } from '../../src/pages/login.page';
import { AutomationPage } from '../../src/pages/automation.page';
import { MessageBotPage } from '../../src/pages/messageBot.page';

const requiredEnv = ['AA_BASE_URL', 'USERNAME', 'PASSWORD'];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);
test.skip(missingEnv.length > 0, `Missing env vars: ${missingEnv.join(', ')}`);

test.describe('Use Case 1 — Message Box Task', () => {
  test('create message box bot (POM)', async ({ page }) => {
    const login = new LoginPage(page);
    const automation = new AutomationPage(page);
    const bot = new MessageBotPage(page);

    // visit and login
    await login.goto();
    await login.login(process.env.USERNAME!, process.env.PASSWORD!);

    // open Automation and folder
    await automation.openAutomation();
    // try to open folder if provided
    if (process.env.FOLDER_NAME) {
      await automation.openFolder(process.env.FOLDER_NAME);
    }

    // Create Task Bot
    await automation.clickCreateTaskBot();

    // Fill create dialog and click Create & edit
    const name = `Playwright_TestMessageBot_${Date.now()}`;
    await bot.fillAndCreate(name, 'Created by Playwright automation');

    // Add Message Box action
    await bot.addMessageBox();

    // Verify properties and fill
    await bot.verifyAndFillProperties('Automation Test', 'This is a Message Box created by Playwright');

    // Save bot and assert
    await bot.saveBot();

    // After save, confirm bot exists in list (search by name)
    await page.goto('/#/bots/repository/private/folders');
    await page.locator('input[placeholder*="Search"]').fill(name);
    await page.locator(`text=${name}`).waitFor({ state: 'visible', timeout: 7000 });
    await expect(page.locator(`text=${name}`)).toBeVisible();
  });
});
