import { config } from '@config';
import { expect, test } from '@playwright/test';

test.describe('Environment', { tag: '@environment' }, () => {
  test(`environment "${config.name}" is up`, async ({ request }) => {
    const url = `${config.apiUrl}/v1/healthcheck`;
    const result = await request.get(url, { timeout: 10_000 }).then(
      (response) => `HTTP ${String(response.status())}`,
      (error: unknown) => (error instanceof Error ? error.message.split('\n')[0] : String(error)),
    );

    expect(result, `Environment "${config.name}" is down: GET ${url}`).toBe('HTTP 200');
  });
});
