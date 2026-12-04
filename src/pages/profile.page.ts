import type { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';
import { HeaderComponent } from './components/header.component';

export class ProfilePage extends BasePage {
  readonly path = '/profile.html';
  readonly header: HeaderComponent;
  readonly email: Locator;
  readonly displayedName: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.email = page.getByTestId('email-value');
    this.displayedName = page.getByTestId('displayed-name');
  }
}
