import { test, expect, request, APIRequestContext } from '@playwright/test';
import dotenv from 'dotenv';
dotenv.config();

import users from '../../../fixtures/users.json';

const baseUrl = process.env.AA_BASE_URL || 'https://www.automationanywhere.com';

test.describe('Learning Instance API flow (auth -> create)', () => {
  let apiContext: APIRequestContext;

  test.beforeAll(async () => {
    apiContext = await request.newContext({ baseURL });
  });

  test('Authenticate, then create learning instance', async () => {
    console.log('Base URL:', baseUrl);
    // 1) Try the v2 authentication endpoint (common)
    const authEndpoints = [
      '/v2/authenticate',            // try first (common)
      '/api/v1/auth/login',          // fallback (your previous placeholder)
      '/v1/authentication'           // older variants
    ];

    let authRes;
    let authBodyText = '';
    for (const ep of authEndpoints) {
      try {
        console.log('Trying auth endpoint:', ep);
        authRes = await apiContext.post(ep, {
          headers: { 'Content-Type': 'application/json' },
          data: {
            username: process.env.AA_USERNAME ?? users.valid.username,
            password: process.env.AA_PASSWORD ?? users.valid.password
          }
        });
        authBodyText = await authRes.text();
        console.log(`-> ${ep} returned`, authRes.status());
        console.log('-> body:', authBodyText);
        if (authRes.status() === 200 || authRes.status() === 201) break;
      } catch (e) {
        console.log('Auth call failed for', ep, e);
      }
    }

    if (!authRes) throw new Error('No auth response — check base URL and network connectivity.');

    // If auth returned 401 with message asking for X-Authorization, that means you were calling protected endpoint — but we just called auth, so check response.
    if (![200, 201].includes(authRes.status())) {
      throw new Error(`Authentication failed (status ${authRes.status()}). Response: ${authBodyText}`);
    }

    // Try to parse token from common places
    let token: string | undefined;
    try {
      const json = JSON.parse(authBodyText);
      token = json.token || json.accessToken || json.data?.token || json.data?.accessToken || json?.auth_token;
      console.log('Auth JSON keys:', Object.keys(json));
    } catch (e) {
      console.log('Auth response not JSON or parse error');
    }

    // If still no token, see if header contains one (some endpoints set it)
    if (!token) {
      const hdr = authRes.headers()['x-authorization'] || authRes.headers()['X-Authorization'] || authRes.headers()['authorization'];
      if (hdr) {
        token = Array.isArray(hdr) ? hdr[0] : hdr;
        console.log('Token found in header:', token?.slice?.(0, 40) + '...');
      }
    }

    if (!token) {
      throw new Error('Could not extract token from auth response. Check the auth endpoint and credentials (see printed response).');
    }

    // 2) Use token to create learning instance. The Control Room often expects X-Authorization header.
    const authHeaderName = 'X-Authorization'; // server message indicated X-Authorization
    const headers: Record<string, string> = {};
    headers[authHeaderName] = token;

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

    console.log('Create status:', createRes.status());
    const createBody = await createRes.text();
    console.log('Create body:', createBody);

    expect([200, 201]).toContain(createRes.status());
    const createJson = JSON.parse(createBody);
    expect(createJson).toHaveProperty('id');
    expect(createJson.name).toBe(instancePayload.name);
  });

  test.afterAll(async () => {
    await apiContext.dispose();
  });
});
