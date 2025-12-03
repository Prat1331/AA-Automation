import { APIRequestContext } from '@playwright/test';

export async function authAndGetToken(api: APIRequestContext, username: string, password: string) {
  const res = await api.post('/api/v1/auth/login', { data: { username, password }});
  if (res.status() >= 400) throw new Error('Login failed: ' + res.status());
  const body = await res.json();
  return body.token;
}
