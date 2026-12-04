import { poolUserFor, type UserCredentials } from '@config';
import { LoginPage, ProfilePage } from '@pages';
import { test as base } from '@playwright/test';

interface Fixtures {
  loginPage: LoginPage;
  profilePage: ProfilePage;
  workerUser: UserCredentials;
}

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },
  workerUser: async ({}, use, testInfo) => {
    await use(poolUserFor(testInfo.parallelIndex));
  },
});

export { expect } from '@playwright/test';
