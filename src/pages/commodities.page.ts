import type { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';

export class CommoditiesPage extends BasePage {
  readonly path = '/financial-commodities.html';
  readonly priceRows: Locator;
  readonly pricesError: Locator;
  readonly pricesStamp: Locator;
  readonly holdingRows: Locator;
  readonly portfolioSummary: Locator;
  readonly portfolioEmpty: Locator;
  readonly portfolioError: Locator;

  constructor(page: Page) {
    super(page);
    this.priceRows = page.locator('#pricesTable tbody tr');
    this.pricesError = page.locator('#pricesError');
    this.pricesStamp = page.locator('#pricesHourStamp');
    this.holdingRows = page.locator('#portfolioTableBody tr');
    this.portfolioSummary = page.locator('#portfolioSummary');
    this.portfolioEmpty = page.locator('#portfolioEmpty');
    this.portfolioError = page.locator('#portfolioError');
  }

  priceRow(symbol: string): Locator {
    return this.priceRows.filter({
      has: this.page.getByRole('cell', { name: symbol, exact: true }),
    });
  }

  holdingRow(symbol: string): Locator {
    return this.holdingRows.filter({
      has: this.page.getByRole('cell', { name: symbol, exact: true }),
    });
  }
}
