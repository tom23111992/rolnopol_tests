import type { Locator, Page } from '@playwright/test';

export class ConfirmationModalComponent {
  readonly confirmButton: Locator;

  constructor(page: Page) {
    this.confirmButton = page.getByTestId('confirmation-modal-confirm');
  }

  async confirm(): Promise<void> {
    await this.confirmButton.click();
  }
}
