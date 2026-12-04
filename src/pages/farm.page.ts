import type { Locator, Page } from '@playwright/test';
import type { NewField } from '@api';
import type { NewAnimal, NewStaff } from '@data/factories/farm.factory';
import { BasePage } from './base.page';
import { selectOptionContaining } from './utils/select-option';

export class FarmPage extends BasePage {
  readonly path = '/staff-fields-main.html';
  readonly fieldsList: Locator;
  readonly animalsList: Locator;
  readonly staffList: Locator;
  private readonly addFieldForm: Locator;
  private readonly addAnimalForm: Locator;
  private readonly addStaffForm: Locator;

  constructor(page: Page) {
    super(page);
    this.fieldsList = page.locator('#fieldsList');
    this.animalsList = page.locator('#animalsList');
    this.staffList = page.locator('#staffList');
    this.addFieldForm = page.locator('form:has(#fieldName)');
    this.addAnimalForm = page.locator('form:has(#animalType)');
    this.addStaffForm = page.locator('form:has(#staffName)');
  }

  fieldCard(name: string): Locator {
    return this.fieldsList.locator('.list-card').filter({ hasText: name });
  }

  animalCard(type: string): Locator {
    return this.animalsList.locator('.list-card').filter({ hasText: type });
  }

  staffCard(fullName: string): Locator {
    return this.staffList.locator('.list-card').filter({ hasText: fullName });
  }

  async addField(field: NewField): Promise<void> {
    await this.page.locator('#openAddFieldModal').click();
    await this.addFieldForm.locator('#fieldName').fill(field.name);
    await this.addFieldForm.locator('#fieldArea').fill(String(field.area));
    await this.addFieldForm.getByRole('button', { name: 'Add Field' }).click();
    await this.addFieldForm.waitFor({ state: 'hidden' });
  }

  async addAnimal(animal: NewAnimal, fieldName: string): Promise<void> {
    await this.page.locator('#openAddAnimalModal').click();
    await this.addAnimalForm.locator('#animalType').selectOption(animal.type);
    await this.addAnimalForm.locator('#animalAmount').fill(String(animal.amount));
    await selectOptionContaining(this.addAnimalForm.locator('#animalField'), fieldName);
    await this.addAnimalForm.getByRole('button', { name: 'Add Animal' }).click();
    await this.addAnimalForm.waitFor({ state: 'hidden' });
  }

  async addStaff(staff: NewStaff): Promise<void> {
    await this.page.locator('#openAddStaffModal').click();
    await this.addStaffForm.locator('#staffName').fill(staff.name);
    await this.addStaffForm.locator('#staffSurname').fill(staff.surname);
    await this.addStaffForm.locator('#staffAge').fill(String(staff.age));
    await this.addStaffForm.getByRole('button', { name: 'Add Staff' }).click();
    await this.addStaffForm.waitFor({ state: 'hidden' });
  }
}
