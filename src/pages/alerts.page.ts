import type { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';
import { NotificationComponent } from './components/notification.component';

export class AlertsPage extends BasePage {
  readonly path = '/alerts.html';
  readonly searchInput: Locator;
  readonly severityFilter: Locator;
  readonly todayAlerts: Locator;
  readonly todayCount: Locator;
  readonly todayList: Locator;
  readonly upcomingAlerts: Locator;
  readonly upcomingCount: Locator;
  readonly celebrationSection: Locator;
  readonly todayLoading: Locator;
  readonly notifications: NotificationComponent;

  constructor(page: Page) {
    super(page);
    this.searchInput = page.getByRole('searchbox', { name: 'Search alerts' });
    this.severityFilter = page.getByRole('combobox', { name: 'Filter severity' });
    this.todayList = page.locator('#todayList');
    this.todayAlerts = this.todayList.locator('.alert-card');
    this.todayCount = page.locator('#todayCount');
    this.upcomingAlerts = page.locator('#upcomingList .alert-card');
    this.upcomingCount = page.locator('#upcomingCount');
    this.celebrationSection = page.locator('#celebrationSection');
    this.todayLoading = this.todayList.locator('.skeleton');
    this.notifications = new NotificationComponent(page);
  }

  alertCard(title: string): Locator {
    return this.page.locator('.alert-card').filter({ hasText: title });
  }
}
