import type { Locator, Page } from '@playwright/test';
import type { UserCredentials } from '@config';
import { BasePage } from './base.page';
import { NotificationComponent } from './components/notification.component';

export type LoginField = 'email' | 'password';

export class LoginPage extends BasePage {
  readonly path = '/login.html';
  readonly form: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly notifications: NotificationComponent;

  constructor(page: Page) {
    super(page);
    this.form = page.getByTestId('login-form');
    this.emailInput = page.getByTestId('email-input');
    this.passwordInput = page.getByTestId('password-input');
    this.submitButton = page.getByTestId('login-submit-btn');
    this.notifications = new NotificationComponent(page);
  }

  fieldError(field: LoginField): Locator {
    return this.form
      .locator('.form-group')
      .filter({ has: this.inputOf(field) })
      .getByRole('alert');
  }

  async isMissingValue(field: LoginField): Promise<boolean> {
    return this.inputOf(field).evaluate(
      (input) => (input as HTMLInputElement).validity.valueMissing,
    );
  }

  async login(credentials: Partial<UserCredentials>): Promise<void> {
    await this.emailInput.fill(credentials.email ?? '');
    await this.passwordInput.fill(credentials.password ?? '');
    await this.submitButton.click();
  }

  private inputOf(field: LoginField): Locator {
    return field === 'email' ? this.emailInput : this.passwordInput;
  }
}
