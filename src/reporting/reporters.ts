import { config } from '@config';
import type { ReporterDescription } from '@playwright/test';
import { version as playwrightVersion } from '@playwright/test/package.json';

export const ALLURE_RESULTS_DIR = 'allure-results';

const { GITHUB_REF_NAME, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SERVER_URL, GITHUB_SHA } =
  process.env;

const ciInfo: Record<string, string> =
  GITHUB_RUN_ID === undefined
    ? { Run: 'local' }
    : {
        Branch: GITHUB_REF_NAME ?? '',
        Commit: GITHUB_SHA?.slice(0, 7) ?? '',
        Run: `${GITHUB_SERVER_URL ?? ''}/${GITHUB_REPOSITORY ?? ''}/actions/runs/${GITHUB_RUN_ID}`,
      };

export const allureReporter: ReporterDescription = [
  'allure-playwright',
  {
    resultsDir: ALLURE_RESULTS_DIR,
    detail: false,
    environmentInfo: {
      Environment: config.name,
      'Base URL': config.baseUrl,
      'API URL': config.apiUrl,
      Browser: 'Chromium (Desktop Chrome)',
      Playwright: playwrightVersion,
      'Node.js': process.version,
      ...ciInfo,
    },
  },
];
