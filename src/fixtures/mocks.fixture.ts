import { config } from '@config';
import { ApiMock } from '@mocks';
import { test as base } from '@playwright/test';

export const mocksTest = base.extend<{ apiMock: ApiMock }>({
  apiMock: async ({ page }, use) => {
    await use(new ApiMock(page, config.apiUrl));
  },
});
