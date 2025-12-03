import { test, expect, request } from '@playwright/test';
import users from '../../fixtures/users.json';

test.describe('Learning Instance API flow', () => {
  let apiContext;

  test.beforeAll( async ({ playwright }) => {
    apiContext = await request.newContext({
      baseURL: process.env.AA_BASE_URL,
      // optionally add headers
    });
  });

  test('Login and create learning instance via API', async () => {
    // 1. Login - find the required endpoint using browser Net tab earlier
    const loginRes = await apiContext.post('/api/v1/auth/login', {
      data: { username: users.valid.username, password: users.valid.password }
    });
    expect(loginRes.status()).toBeOneOf([200, 201]);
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

    expect(createRes.status()).toBeOneOf([200, 201]);
    const body = await createRes.json();
    expect(body).toHaveProperty('id');
    expect(body.name).toBe(instancePayload.name);
    expect(body.status).toBeDefined();
  });

  test.afterAll(async () => {
    await apiContext.dispose();
  });
});
