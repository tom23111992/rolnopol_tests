import {
  AuthClient,
  FieldsClient,
  FinancialClient,
  UsersClient,
  type NewField,
  type NewUser,
} from '@api';
import { config, poolUserFor, type UserCredentials, type UserRole } from '@config';
import { buildUser } from '@data/factories/user.factory';
import { TEST_CARD } from '@data/payment.data';
import { test as base } from '@playwright/test';

export interface UserSetup {
  role?: string;
  balance?: number;
  fields?: NewField[];
}

export interface SetupApi {
  auth: AuthClient;
  fields: FieldsClient;
  financial: FinancialClient;
  users: UsersClient;
}

interface UsersFixtures {
  workerUser: UserCredentials;
  credentialsFor: (role: UserRole) => UserCredentials;
  api: SetupApi;
  deleteAfterTest: (user: UserCredentials) => void;
  createUser: (setup?: UserSetup) => Promise<NewUser>;
}

export const usersTest = base.extend<UsersFixtures>({
  workerUser: async ({}, use, testInfo) => {
    await use(poolUserFor(testInfo.parallelIndex));
  },
  credentialsFor: async ({ workerUser }, use) => {
    await use((role) => (role === 'worker' ? workerUser : config.users[role]));
  },
  api: async ({ request }, use) => {
    await use({
      auth: new AuthClient(request, config.apiUrl),
      fields: new FieldsClient(request, config.apiUrl),
      financial: new FinancialClient(request, config.apiUrl),
      users: new UsersClient(request, config.apiUrl),
    });
  },
  deleteAfterTest: async ({ api }, use) => {
    const users: UserCredentials[] = [];
    await use((user) => {
      users.push(user);
    });
    for (const user of users) {
      const token = await api.auth.login(user).catch(() => undefined);
      if (token !== undefined) {
        await api.users.deleteProfile(token);
      }
    }
  },
  createUser: async ({ api, deleteAfterTest }, use) => {
    await use(async ({ role, balance, fields = [] } = {}) => {
      const user = buildUser(role);
      deleteAfterTest(user);
      await api.auth.register(user);
      const token = await api.auth.login(user);
      for (const field of fields) {
        await api.fields.create(field, token);
      }
      if (balance !== undefined && balance > 0) {
        await api.financial.addIncome(balance, TEST_CARD, token);
      }
      return user;
    });
  },
});

export const annotateUser = (role: string, login: string): void => {
  usersTest.info().annotations.push({ type: 'logged in as', description: `${role} (${login})` });
};
