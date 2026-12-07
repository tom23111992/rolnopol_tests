import { config } from '@config';
import {
  ACCESS_TOKEN_REQUIRED,
  INVALID_ADMIN_TOKEN,
  INVALID_TOKEN,
  PROTECTED_ENDPOINTS,
} from '@data/api.data';
import { expect, test } from '@fixtures';

test.describe('Authorization', { tag: '@api' }, () => {
  for (const endpoint of PROTECTED_ENDPOINTS) {
    test(`${endpoint.name} requires a token`, async ({ anonymousApi }) => {
      const response = await endpoint.call(anonymousApi);

      expect(response.status).toBe(401);
      expect(response.error).toBe(ACCESS_TOKEN_REQUIRED);
    });

    test(`${endpoint.name} rejects a forged token`, async ({ anonymousApi }) => {
      const response = await endpoint.call(anonymousApi.authorize('forged.token.value'));

      expect(response.status).toBe(403);
      expect(response.error).toBe(INVALID_TOKEN);
    });
  }

  test.describe('regular user', () => {
    test.use({ apiAs: 'withData' });

    test('cannot use the admin API with own token', async ({ userApi, adminApi }) => {
      const response = await adminApi.authorize(userApi.token).users();

      expect(response.status).toBe(403);
      expect(response.error).toBe(INVALID_ADMIN_TOKEN);
    });
  });

  test('admin sees every configured account', async ({ adminApi }) => {
    const [users, stats] = await Promise.all([adminApi.users(), adminApi.stats()]);
    const emails = users.data?.users.map((user) => user.email) ?? [];

    const configured = [
      config.users.withData.email,
      config.users.empty.email,
      ...config.users.pool.map((user) => user.email),
    ];

    expect(users.status).toBe(200);
    expect(emails).toStrictEqual(expect.arrayContaining(configured));
    expect(stats.data?.users.total).toBeGreaterThanOrEqual(configured.length);
  });
});
