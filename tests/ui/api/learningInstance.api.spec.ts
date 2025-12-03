import { test, expect, request, APIRequestContext } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

import users from '../../../fixtures/users.json';

const baseUrl = process.env.AA_BASE_URL || 'https://www.automationanywhere.com';

test.describe('Learning Instance API flow (auth -> create)', () => {
  let apiContext: APIRequestContext;

  test.beforeAll(async () => {
    apiContext = await request.newContext({
      baseURL: baseUrl
    });
  });

  test('Authenticate, then create learning instance', async () => {
    console.log('Base URL:', baseUrl);

    // Try authentication endpoints (debug flow)
    const authEndpoints = [
      '/v2/authenticate',
      '/api/v1/auth/login',
      '/v1/authentication'
    ];

    let authRes: any;
    let authBodyText = '';

    for (const ep of authEndpoints) {
      try {
        console.log('\nTrying auth endpoint:', ep);
        authRes = await apiContext.post(ep, {
          headers: { 'Content-Type': 'application/json' },
          data: {
            username: process.env.AA_USERNAME ?? users.valid.username,
            password: process.env.AA_PASSWORD ?? users.valid.password
          }
        });

        authBodyText = await authRes.text();
        console.log(`-> ${ep} STATUS:`, authRes.status());
        console.log('-> BODY:', authBodyText);

        if ([200, 201].includes(authRes.status())) break;
      } catch (err) {
        console.log('Error calling', ep, err);
      }
    }

    if (!authRes) throw new Error('Authentication request did not return any response.');

    if (![200, 201].includes(authRes.status())) {
      throw new Error(
        `Authentication failed (status ${authRes.status()}). Response body:\n${authBodyText}`
      );
    }

    let token: string | undefined;

    try {
      const json = JSON.parse(authBodyText);
      console.log('Auth JSON keys:', Object.keys(json));

      token =
        json.token ||
        json.accessToken ||
        json?.data?.token ||
        json?.data?.accessToken ||
        json?.auth_token;
    } catch (e) {
      console.log('Auth body not JSON.');
    }

    if (!token) {
      const hdr =
        authRes.headers()['x-authorization'] ||
        authRes.headers()['X-Authorization'] ||
        authRes.headers()['authorization'];

      if (hdr) {
        token = Array.isArray(hdr) ? hdr[0] : hdr;
        console.log('Token found in header:', token);
      }
    }

    if (!token) {
      throw new Error('Could not extract token — the login flow needs to be adjusted. See logs.');
    }

    // Use token in X-Authorization header
    const headers = {
      'X-Authorization': token
    };

    const instancePayload = {
      name: 'Invoice_LI_01',
      description: 'Invoice extraction learning instance',
      documentType: 'Invoices',
      language: 'English',
      locale: 'en-US',
      provider: 'AutomationAnywhere'
    };

    const createRes = await apiContext.post('/api/v1/learning-instances', {
      headers,
      data: instancePayload
    });

    console.log('Create STATUS:', createRes.status());
    const createBodyText = await createRes.text();
    console.log('Create BODY:', createBodyText);

    expect([200, 201]).toContain(createRes.status());
  });

  test.afterAll(async () => {
    await apiContext?.dispose();
  });
});
