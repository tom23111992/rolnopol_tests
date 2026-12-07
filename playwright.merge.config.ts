import { defineConfig } from '@playwright/test';
import { allureReporter } from '@reporting';

export default defineConfig({
  testDir: './tests',
  reporter: [
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'junit-results.xml' }],
    ['json', { outputFile: 'results.json' }],
    allureReporter,
  ],
});
