import type { Locator, Page } from '@playwright/test';

export class NotificationComponent {
  readonly error: Locator;

  constructor(page: Page) {
    this.error = page.locator('.notifications-container .notification.error');
  }
}
