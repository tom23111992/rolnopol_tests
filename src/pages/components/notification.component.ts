import type { Locator, Page } from '@playwright/test';

export class NotificationComponent {
  readonly error: Locator;
  readonly success: Locator;
  readonly errorMessage: Locator;

  constructor(page: Page) {
    const container = page.locator('.notifications-container');
    this.error = container.locator('.notification.error');
    this.success = container.locator('.notification.success');
    this.errorMessage = this.error.locator('.notification-message');
  }

  errorWith(text: string): Locator {
    return this.error.filter({ hasText: text }).first();
  }

  successWith(text: string): Locator {
    return this.success.filter({ hasText: text }).first();
  }
}
