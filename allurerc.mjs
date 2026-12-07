import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'allure';

const RESULTS_DIR = './allure-results';
const environment = process.env.ENV ?? 'local';
const forSite = process.env.ALLURE_TARGET === 'site';

const readProperties = (file) =>
  existsSync(file)
    ? Object.fromEntries(
        readFileSync(file, 'utf8')
          .split('\n')
          .filter((line) => line.includes('=') && !line.startsWith('#'))
          .map((line) => {
            const index = line.search(/(?<!\\)=/);
            const unescape = (text) => text.replace(/\\(.)/g, '$1').trim();
            return [unescape(line.slice(0, index)), unescape(line.slice(index + 1))];
          }),
      )
    : {};

export default defineConfig({
  name: 'Rolnopol tests',
  output: forSite ? './allure-site' : './allure-report',
  historyPath: forSite ? './allure-history/previous.jsonl' : './allure-history/history.jsonl',
  appendHistory: !forSite,
  historyLimit: 20,
  environments: {
    default: {
      name: environment,
      variables: readProperties(`${RESULTS_DIR}/environment.properties`),
      matcher: () => true,
    },
  },
  plugins: {
    awesome: {
      options: {
        singleFile: !forSite,
        reportLanguage: 'en',
        groupBy: ['parentSuite', 'suite', 'subSuite'],
      },
    },
  },
});
