import {
  INVALID_CREDENTIALS_MESSAGE,
  PASSWORD_REQUIRED_MESSAGE,
  invalidCredentials,
} from '@data/login.data';
import { expect, test } from '@fixtures';

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test(
    'user logs in and lands on own profile',
    { tag: '@smoke' },
    async ({ page, loginPage, profilePage, workerUser }) => {
      await loginPage.login(workerUser);

      await expect(page).toHaveURL(profilePage.urlPattern);
      await expect(profilePage.email).toHaveText(workerUser.email);
      await expect(profilePage.header.logoutButton).toBeVisible();
    },
  );

  for (const credentials of invalidCredentials) {
    test(`login is rejected for ${credentials.case}`, async ({ page, loginPage }) => {
      await loginPage.login(credentials);

      await expect(loginPage.notifications.error).toContainText(INVALID_CREDENTIALS_MESSAGE);
      await expect(page).toHaveURL(loginPage.urlPattern);
    });
  }

  test('empty password shows a validation error', async ({ page, loginPage, workerUser }) => {
    await loginPage.login({ email: workerUser.email });

    await expect(loginPage.fieldError('password')).toHaveText(PASSWORD_REQUIRED_MESSAGE);
    await expect(page).toHaveURL(loginPage.urlPattern);
  });

  test('empty email blocks form submission', async ({ page, loginPage, workerUser }) => {
    await loginPage.login({ password: workerUser.password });

    expect(await loginPage.isMissingValue('email')).toBe(true);
    await expect(loginPage.notifications.error).toBeHidden();
    await expect(page).toHaveURL(loginPage.urlPattern);
  });
});
