import type { ApiEnvelope } from '@api';
import type { Page, Route } from '@playwright/test';

type FeatureFlags = Record<string, boolean>;

export class ApiMock {
  private readonly apiPath: string;

  constructor(
    private readonly page: Page,
    apiUrl: string,
  ) {
    this.apiPath = new URL(apiUrl).pathname.replace(/\/$/, '');
  }

  async setFeatureFlags(flags: FeatureFlags): Promise<void> {
    await this.route('v1/feature-flags', async (route) => {
      const response = await route.fetch();
      const body = (await response.json()) as ApiEnvelope<{ flags: FeatureFlags }>;
      await route.fulfill({
        response,
        json: { ...body, data: { ...body.data, flags: { ...body.data.flags, ...flags } } },
      });
    });
  }

  async respondWith(endpoint: string, data: unknown): Promise<void> {
    await this.route(endpoint, (route) =>
      route.fulfill({ status: 200, json: { success: true, data } }),
    );
  }

  async failWith(endpoint: string, status: number, error: string): Promise<void> {
    await this.route(endpoint, (route) =>
      route.fulfill({ status, json: { success: false, error } }),
    );
  }

  async respondWithRaw(endpoint: string, status: number, body: string): Promise<void> {
    await this.route(endpoint, (route) =>
      route.fulfill({ status, contentType: 'application/json', body }),
    );
  }

  private async route(endpoint: string, handler: (route: Route) => Promise<void>): Promise<void> {
    const pathname = `${this.apiPath}/${endpoint}`;
    await this.page.route((url) => url.pathname === pathname, handler);
  }
}
