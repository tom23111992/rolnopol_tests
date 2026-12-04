import { AdminClient, AuthClient, UserSessionClient, type ApiCall } from '@api';
import { config, type UserRole } from '@config';
import { expect } from '@playwright/test';
import { annotateUser, usersTest } from './users.fixture';

interface ApiSessionFixtures {
  apiAs: UserRole;
  apiCalls: ApiCall[];
  apiFor: (role: UserRole) => Promise<UserSessionClient>;
  userApi: UserSessionClient;
  anonymousApi: UserSessionClient;
  adminApi: AdminClient;
}

const formatCalls = (calls: ApiCall[]): string =>
  calls
    .map(
      (call) =>
        `${call.method.padEnd(6)} ${call.path.padEnd(32)} ${String(call.status)}  ${String(call.durationMs).padStart(5)} ms`,
    )
    .join('\n');

export const apiSessionTest = usersTest.extend<ApiSessionFixtures>({
  apiAs: ['worker', { option: true }],
  apiCalls: async ({}, use, testInfo) => {
    const calls: ApiCall[] = [];
    await use(calls);
    if (calls.length === 0) {
      return;
    }
    await testInfo.attach('api-calls', { body: formatCalls(calls), contentType: 'text/plain' });
    const slowCalls = calls.filter((call) => call.durationMs > config.apiResponseBudgetMs);
    expect(
      slowCalls,
      `API calls slower than ${String(config.apiResponseBudgetMs)} ms:\n${formatCalls(slowCalls)}`,
    ).toEqual([]);
  },
  apiFor: async ({ request, apiCalls, credentialsFor }, use) => {
    const auth = new AuthClient(request, config.apiUrl);
    await use(async (role) =>
      apiSessionTest.step(
        `log in to the API as "${role}"`,
        async () => {
          const credentials = credentialsFor(role);
          annotateUser(`api ${role}`, credentials.email);
          const token = await auth.login(credentials);
          return new UserSessionClient(request, config.apiUrl, (call) =>
            apiCalls.push(call),
          ).authorize(token);
        },
        { box: true },
      ),
    );
  },
  userApi: async ({ apiFor, apiAs }, use) => {
    await use(await apiFor(apiAs));
  },
  anonymousApi: async ({ request, apiCalls }, use) => {
    await use(new UserSessionClient(request, config.apiUrl, (call) => apiCalls.push(call)));
  },
  adminApi: async ({ request, apiCalls }, use) => {
    annotateUser('api admin', config.admin.username);
    const token = await new AdminClient(request, config.apiUrl).login(config.admin);
    await use(
      new AdminClient(request, config.apiUrl, (call) => apiCalls.push(call)).authorize(token),
    );
  },
});
