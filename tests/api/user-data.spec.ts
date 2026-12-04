import { USER_ROLES } from '@data/api.data';
import { expect, test } from '@fixtures';

test.describe('User data', { tag: '@api' }, () => {
  test.describe('account with farm data', () => {
    test.use({ apiAs: 'withData' });

    test('farm resources are returned only for the logged-in user', async ({ userApi }) => {
      const profile = await userApi.profile();
      const [fields, animals, staff] = await Promise.all([
        userApi.fields(),
        userApi.animals(),
        userApi.staff(),
      ]);

      for (const resources of [fields.data, animals.data, staff.data]) {
        expect(resources).not.toHaveLength(0);
        expect(new Set(resources?.map((resource) => resource.userId))).toStrictEqual(
          new Set([profile.data?.id]),
        );
      }
    });

    test('account balance matches the sum of its transactions', async ({ userApi }) => {
      const { data } = await userApi.account();
      const transactions = data?.account.transactions ?? [];
      const sum = transactions.reduce(
        (total, transaction) =>
          total + (transaction.type === 'income' ? transaction.amount : -transaction.amount),
        0,
      );

      expect(transactions).not.toHaveLength(0);
      expect(data?.account.balance).toBeCloseTo(sum, 2);
      expect(data?.account.currency).toBe('ROL');
    });
  });

  test.describe('account without data', () => {
    test.use({ apiAs: 'empty' });

    test('has no farm resources, offers or money', async ({ userApi }) => {
      const [fields, animals, staff, account, myOffers] = await Promise.all([
        userApi.fields(),
        userApi.animals(),
        userApi.staff(),
        userApi.account(),
        userApi.myOffers(),
      ]);

      expect(fields.data).toStrictEqual([]);
      expect(animals.data).toStrictEqual([]);
      expect(staff.data).toStrictEqual([]);
      expect(myOffers.data?.offers).toStrictEqual([]);
      expect(account.data?.account).toMatchObject({ balance: 0, transactions: [] });
    });
  });

  for (const role of USER_ROLES) {
    test.describe(`logged in as ${role}`, () => {
      test.use({ apiAs: role });

      test('profile belongs to the logged-in user', async ({ userApi, credentialsFor }) => {
        const profile = await userApi.profile();

        expect(profile.status).toBe(200);
        expect(profile.data).toMatchObject({
          email: credentialsFor(role).email,
          isActive: true,
        });
      });
    });
  }
});
