import { defineConfig } from 'allure';

export default defineConfig({
  name: 'Rolnopol tests',
  output: './allure-report',
  historyPath: './allure-history/history.jsonl',
  historyLimit: 20,
  plugins: {
    awesome: {
      options: {
        singleFile: true,
        reportLanguage: 'en',
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
