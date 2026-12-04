import type { Locator, Page } from '@playwright/test';

export class HeaderComponent {
  readonly profileLink: Locator;
  readonly logoutButton: Locator;

  constructor(page: Page) {
    const header = page.getByTestId('header-component');
    this.profileLink = header.getByTestId('nav-profile');
    this.logoutButton = header.getByTestId('logout-btn');
  }
}
