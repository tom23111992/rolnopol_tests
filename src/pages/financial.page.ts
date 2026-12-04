import type { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';

export class FinancialPage extends BasePage {
  readonly path = '/financial.html';
  readonly currentBalance: Locator;
  readonly transactions: Locator;

  constructor(page: Page) {
    super(page);
    this.currentBalance = page.locator('#current-balance');
    this.transactions = page.locator('#transactions-container');
  }
}
