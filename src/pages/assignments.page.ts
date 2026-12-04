import type { Locator, Page } from '@playwright/test';
import { BasePage } from './base.page';
import { selectOptionContaining } from './utils/select-option';

export class AssignmentsPage extends BasePage {
  readonly path = '/staff-fields-assign.html';
  readonly newAssignmentButton: Locator;
  readonly fieldSelect: Locator;
  readonly staffSelect: Locator;
  readonly assignButton: Locator;

  constructor(page: Page) {
    super(page);
    this.newAssignmentButton = page.locator('#openAssignModal');
    this.fieldSelect = page.locator('#assignField');
    this.staffSelect = page.locator('#assignStaff');
    this.assignButton = page.getByRole('button', { name: 'Assign Staff' });
  }

  async assign(fieldName: string, staffFullName: string): Promise<void> {
    await this.newAssignmentButton.click();
    await selectOptionContaining(this.fieldSelect, fieldName);
    await selectOptionContaining(this.staffSelect, staffFullName);
    await this.assignButton.click();
    await this.assignButton.waitFor({ state: 'hidden' });
  }
}
