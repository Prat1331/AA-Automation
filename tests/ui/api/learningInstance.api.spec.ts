import { test, expect, request, APIRequestContext } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

import users from '../../../fixtures/users.json';

const baseUrl = process.env.AA_BASE_URL;
test.skip(!baseUrl, 'Set AA_BASE_URL to run learning instance API tests');

test.describe('Learning Instance API flow', () => {
  let apiContext: APIRequestContext;

  test.beforeAll(async () => {
    apiContext = await request.newContext({
      baseURL: baseUrl
    });
  });

  test('Login and create learning instance via API', async () => {
    // 1. Login - find the required endpoint using browser Net tab earlier
    const loginRes = await apiContext.post('/api/v1/auth/login', {
      data: { username: users.valid.username, password: users.valid.password }
    });
    expect([200, 201]).toContain(loginRes.status());
    const tokenBody = await loginRes.json();
    expect(tokenBody).toHaveProperty('token');

    const authHeader = { Authorization: `Bearer ${tokenBody.token}` };

    // 2. Create Learning Instance
    const instancePayload = {
      name: 'Invoice_LI_01',
      description: 'Invoice extraction learning instance',
      documentType: 'Invoices',
      language: 'English',
      locale: 'en-US',
      provider: 'AutomationAnywhere'
    };

    const createRes = await apiContext.post('/api/v1/learning-instances', {
      headers: authHeader,
      data: instancePayload
    });

    expect([200, 201]).toContain(createRes.status());
    const body = await createRes.json();
    expect(body).toHaveProperty('id');
    expect(body.name).toBe(instancePayload.name);
    expect(body.status).toBeDefined();
  });

  test.afterAll(async () => {
    await apiContext?.dispose();
  });
});
