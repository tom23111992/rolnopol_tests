import { buildAnimals, buildField, buildStaff } from '@data/factories/farm.factory';
import { buildUser } from '@data/factories/user.factory';
import { REGISTRATION_REDIRECT_TIMEOUT, REGISTRATION_SUCCESS_MESSAGE } from '@data/register.data';
import { expect, test } from '@fixtures';

test.describe('Farm setup', { tag: '@e2e' }, () => {
  test('new user registers and sets up a farm with field, animals and staff', async ({
    page,
    registerPage,
    loginPage,
    profilePage,
    farmPage,
    assignmentsPage,
    deleteAfterTest,
    uiStep,
  }) => {
    test.slow();
    const user = buildUser('farmer');
    deleteAfterTest(user);
    const field = buildField();
    const animals = buildAnimals();
    const staffNames = buildStaff().map((member) => ({
      member,
      fullName: `${member.name} ${member.surname}`,
    }));

    await uiStep('register a new account', async () => {
      await registerPage.open();
      await registerPage.register(user);
      await expect(
        registerPage.notifications.successWith(REGISTRATION_SUCCESS_MESSAGE),
      ).toBeVisible();
      await expect(page).toHaveURL(loginPage.urlPattern, {
        timeout: REGISTRATION_REDIRECT_TIMEOUT,
      });
    });

    await uiStep('log in with the new credentials', async () => {
      await loginPage.login(user);
      await expect(page).toHaveURL(profilePage.urlPattern);
    });

    await uiStep('add a field', async () => {
      await farmPage.open();
      await farmPage.addField(field);
      await expect(farmPage.fieldCard(field.name)).toContainText(`${String(field.area)} ha`);
    });

    await uiStep('add animals assigned to the field', async () => {
      for (const animal of animals) {
        await farmPage.addAnimal(animal, field.name);
        await expect(farmPage.animalCard(animal.label)).toContainText(field.name);
      }
    });

    await uiStep('add staff members and assign them to the field', async () => {
      for (const { member, fullName } of staffNames) {
        await farmPage.addStaff(member);
        await expect(farmPage.staffCard(fullName)).toBeVisible();
      }
      await assignmentsPage.open();
      for (const { fullName } of staffNames) {
        await assignmentsPage.assign(field.name, fullName);
      }
    });

    await uiStep('farm overview lists all resources', async () => {
      await farmPage.open();
      for (const animal of animals) {
        await expect(farmPage.fieldCard(field.name)).toContainText(
          `${String(animal.amount)} ${animal.label}`,
        );
        await expect(farmPage.animalCard(animal.label)).toContainText(field.name);
      }
      for (const { fullName } of staffNames) {
        await expect(farmPage.staffCard(fullName)).toContainText(field.name);
      }
    });
  });
});
