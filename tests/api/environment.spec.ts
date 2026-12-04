import { config } from '@config';
import { expect, test } from '@playwright/test';

test.describe('Environment', { tag: '@smoke' }, () => {
  test('application is healthy', async ({ request }) => {
    const response = await request.get(`${config.apiUrl}/v1/healthcheck`);

    expect(response.status()).toBe(200);
    expect(await response.json()).toMatchObject({ data: { status: 'healthy' } });
  });

  const accounts = [
    { role: 'user with data', user: config.users.withData },
    { role: 'empty user', user: config.users.empty },
    ...config.users.pool.map((user, index) => ({ role: `pool user #${String(index)}`, user })),
  ];

  for (const { role, user } of accounts) {
    test(`${role} (${user.email}) can log in`, async ({ request }) => {
      const response = await request.post(`${config.apiUrl}/v1/login`, { data: user });

      expect(response.status(), `login of ${user.email}`).toBe(200);
      expect(await response.json()).toMatchObject({ data: { user: { email: user.email } } });
    });
  }
});
