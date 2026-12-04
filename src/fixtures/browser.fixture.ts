import { AuthClient } from '@api';
import { config, type UserRole } from '@config';
import type { BrowserContext } from '@playwright/test';
import { pageObjects, type PageObjects } from './pages.fixture';
import { annotateUser, usersTest } from './users.fixture';

interface BrowserFixtures {
  loggedInAs: UserRole | undefined;
  apiLogin: undefined;
  sessionContexts: Map<string, BrowserContext>;
  openSession: (name: string) => Promise<PageObjects>;
  uiStep: <T>(title: string, body: () => Promise<T>) => Promise<T>;
}

export const browserTest = usersTest.extend<BrowserFixtures>({
  loggedInAs: [undefined, { option: true }],
  apiLogin: [
    async ({ context, credentialsFor, loggedInAs }, use) => {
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
      await use(undefined);
    },
    { auto: true },
  ],
  sessionContexts: async ({}, use) => {
    const contexts = new Map<string, BrowserContext>();
    await use(contexts);
    await Promise.all([...contexts.values()].map((context) => context.close()));
  },
  openSession: async ({ browser, sessionContexts }, use) => {
    await use(async (name) => {
      const context = await browser.newContext();
      sessionContexts.set(name, context);
      return pageObjects(await context.newPage());
    });
  },
  uiStep: async ({ context, sessionContexts }, use, testInfo) => {
    await use((title, body) =>
      browserTest.step(title, async () => {
        try {
          return await body();
        } finally {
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
              await testInfo.attach(label, { body: screenshot, contentType: 'image/png' });
            }
          }
        }
      }),
    );
  },
});
