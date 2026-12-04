import { mergeTests } from '@playwright/test';
import { apiSessionTest } from './api-session.fixture';
import { browserTest } from './browser.fixture';
import { mocksTest } from './mocks.fixture';
import { pagesTest } from './pages.fixture';

export const test = mergeTests(pagesTest, browserTest, mocksTest, apiSessionTest);

export { expect } from '@playwright/test';
export type { PageObjects } from './pages.fixture';
export type { SetupApi, UserSetup } from './users.fixture';
