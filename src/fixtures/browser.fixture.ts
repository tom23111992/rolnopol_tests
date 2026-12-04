import { AuthClient } from '@api';
import { config, type UserRole } from '@config';
import type { BrowserContext } from '@playwright/test';
import { attachment } from 'allure-js-commons';
import { BrowserApiCalls, type BrowserApiCall } from './browser-api-calls';
import { pageObjects, type PageObjects } from './pages.fixture';
import { annotateUser, usersTest } from './users.fixture';

interface BrowserFixtures {
  loggedInAs: UserRole | undefined;
  browserApiCalls: BrowserApiCalls;
  sessionContexts: Map<string, BrowserContext>;
  openSession: (name: string) => Promise<PageObjects>;
  uiStep: <T>(title: string, body: () => Promise<T>, options?: UiStepOptions) => Promise<T>;
}

export interface UiStepOptions {
  apiCalls?: readonly string[];
}

export const browserTest = usersTest.extend<BrowserFixtures>({
  loggedInAs: [undefined, { option: true }],
  browserApiCalls: async ({}, use) => {
    await use(new BrowserApiCalls());
  },
  context: async ({ context, browserApiCalls, credentialsFor, loggedInAs }, use) => {
    browserApiCalls.watch(context);
    if (loggedInAs !== undefined) {
      const credentials = credentialsFor(loggedInAs);
      annotateUser(`browser ${loggedInAs}`, credentials.email);
      const { user } = await new AuthClient(context.request, config.apiUrl).startSession(
        credentials,
      );
      await context.addCookies(
        Object.entries({
          rolnopolIsLogged: 'true',
          rolnopolUserId: String(user.id),
          rolnopolUserLabel: encodeURIComponent(user.displayedName ?? user.email),
        }).map(([name, value]) => ({ name, value, url: config.baseUrl })),
      );
    }
    await use(context);
  },
  sessionContexts: async ({}, use) => {
    const contexts = new Map<string, BrowserContext>();
    await use(contexts);
    await Promise.all([...contexts.values()].map((context) => context.close()));
  },
  openSession: async ({ browser, browserApiCalls, sessionContexts }, use) => {
    await use(async (name) => {
      const context = await browser.newContext();
      browserApiCalls.watch(context);
      sessionContexts.set(name, context);
      return pageObjects(await context.newPage());
    });
  },
  uiStep: async ({ context, browserApiCalls, sessionContexts }, use) => {
    await use((title, body, { apiCalls = [] } = {}) =>
      browserTest.step(
        title,
        async () => {
          browserApiCalls.start(apiCalls);
          try {
            return await body();
          } finally {
            await attachApiCalls(await browserApiCalls.stop());
            const sessions: [string, BrowserContext][] = [['main', context], ...sessionContexts];
            const pages = sessions.flatMap(([name, browserContext]) =>
              browserContext
                .pages()
                .filter((page) => page.url() !== 'about:blank')
                .map((page) => ({ name, page })),
            );
            for (const { name, page } of pages) {
              const label = pages.length > 1 ? `${title} [${name}]` : title;
              const screenshot = await page.screenshot({ fullPage: true }).catch(() => undefined);
              if (screenshot !== undefined) {
                await attachment(label, screenshot, 'image/png');
              }
            }
          }
        },
        { box: true },
      ),
    );
  },
});

const attachJson = async (name: string, value: unknown): Promise<void> => {
  await attachment(name, JSON.stringify(value, null, 2), 'application/json');
};

const attachApiCalls = async (calls: BrowserApiCall[]): Promise<void> => {
  for (const call of calls) {
    await browserTest.step(call.title, async () => {
      await attachJson('request', call.request);
      await attachJson('response', call.response);
    });
  }
};
