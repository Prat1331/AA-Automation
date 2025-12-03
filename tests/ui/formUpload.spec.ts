import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/loginPage';
import { AutomationMenuPage } from '../../pages/automationMenuPage';
import { FormBuilderPage } from '../../pages/formBuilderPage';
import users from '../../fixtures/users.json';

test('Create Form with File Upload - UI', async ({ page }) => {
  const login = new LoginPage(page);
  const menu = new AutomationMenuPage(page);
  const form = new FormBuilderPage(page);

  await login.login(users.valid.username, users.valid.password);
  await menu.openCreateForm();

  await expect(page.locator(form.nameInput)).toBeVisible();
  await form.createFormWithUpload('Form_LI_01', 'fixtures/sampleFiles/sample.pdf');

  // verify backend response UI or element indicating file uploaded
  await expect(page.locator('text=File uploaded successfully')).toBeVisible({ timeout: 10000 });
});
