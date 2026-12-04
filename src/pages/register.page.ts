import type { Locator, Page } from '@playwright/test';
import type { NewUser } from '@api';
import { BasePage } from './base.page';
import { NotificationComponent } from './components/notification.component';

export class RegisterPage extends BasePage {
  readonly path = '/register.html';
  readonly emailInput: Locator;
  readonly displayNameInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly notifications: NotificationComponent;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.getByTestId('email-input');
    this.displayNameInput = page.getByTestId('display-name-input');
    this.passwordInput = page.getByTestId('password-input');
    this.submitButton = page.getByTestId('register-submit-btn');
    this.notifications = new NotificationComponent(page);
  }

  async register(user: NewUser): Promise<void> {
    await this.emailInput.fill(user.email);
    await this.displayNameInput.fill(user.displayedName);
    await this.passwordInput.fill(user.password);
    await this.submitButton.click();
  }
}
