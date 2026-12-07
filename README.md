# rolnopol_tests

Test automation framework for the [Rolnopol](https://github.com/jaktestowac/rolnopol) web application, built with [Playwright](https://playwright.dev/) and TypeScript: end-to-end UI tests, REST API tests and frontend tests on mocked API responses.

| Document                                                             | Content                                                                              |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| README (this file)                                                   | running the application and the tests, environments, CI                              |
| [Architecture](./docs/ARCHITECTURE.md)                               | technologies, project structure, layers, fixtures, test design, test data, reporting |
| [Assumptions and limitations](./docs/ASSUMPTIONS-AND-LIMITATIONS.md) | what the framework assumes, where it stops, application bugs found by the tests      |

**Latest test report:** https://tom23111992.github.io/rolnopol_tests/ (Allure report of the latest run of the `Tests` workflow; see [Test reports](#test-reports)).

## Quick start

```bash
npm run app:up                        # start the application under test (Docker)
npm ci                                # install dependencies
npx playwright install chromium       # install the browser
npm test                              # run all tests
npm run report                        # open the HTML report
npm run report:allure                 # build the Allure report: allure-report/index.html
```

## Table of contents

- [Prerequisites](#prerequisites)
- [Running the application under test](#running-the-application-under-test)
  - [With Docker (recommended)](#with-docker-recommended)
  - [Changing the application version](#changing-the-application-version)
  - [Resetting application data](#resetting-application-data)
  - [Without Docker (fallback)](#without-docker-fallback)
- [Demo accounts](#demo-accounts)
- [Project setup](#project-setup)
- [Test suites](#test-suites)
- [Running tests](#running-tests)
- [Environments and configuration](#environments-and-configuration)
  - [One file per environment](#one-file-per-environment)
  - [Rate limits and the synthetic token](#rate-limits-and-the-synthetic-token)
  - [Selecting an environment](#selecting-an-environment)
  - [Adding an environment (dev, qa, ...)](#adding-an-environment-dev-qa-)
  - [Test accounts](#test-accounts)
- [Test reports](#test-reports)
- [Continuous integration](#continuous-integration)
  - [Lint (`lint.yml`)](#lint-lintyml)
  - [Tests (`tests.yml`)](#tests-testsyml)
  - [Dependency updates](#dependency-updates)
- [Code quality](#code-quality)
- [Troubleshooting](#troubleshooting)

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) with Docker Compose v2 (`docker compose`)
- [Node.js](https://nodejs.org/) 22 or newer (see `.nvmrc`)
- [Git](https://git-scm.com/)

## Running the application under test

The source code of Rolnopol is **not** stored in this repository. The Docker image is built from a **pinned revision** of the upstream repository, so tests always run against a known version of the application, locally and in CI alike.

Rolnopol needs no external database: it stores its data in JSON files inside the container.

### With Docker (recommended)

```bash
# Build the image and start the app; waits until the app reports healthy
docker compose up -d --build --wait
```

The application is then available at:

| What        | URL                                      |
| ----------- | ---------------------------------------- |
| Web UI      | http://localhost:3000                    |
| Swagger UI  | http://localhost:3000/api-docs           |
| Healthcheck | http://localhost:3000/api/v1/healthcheck |

Other useful commands:

```bash
docker compose ps                 # status (should be "healthy")
npm run app:logs                  # follow application logs (docker compose logs -f rolnopol)
npm run app:down                  # stop and remove the container (docker compose down)
```

The image builds on both `amd64` (e.g. GitHub Actions runners) and `arm64` (e.g. Apple Silicon Macs).

To expose the app on a different host port:

```bash
APP_PORT=3001 docker compose up -d --wait
```

### Changing the application version

The pinned revision is defined in [`docker-compose.yml`](./docker-compose.yml) (`ROLNOPOL_REF`, a commit SHA from the upstream repository). To try another version without editing the file:

```bash
ROLNOPOL_REF=<commit-sha> docker compose up -d --build --wait
```

### Resetting application data

The application persists every change (including logins) to its JSON files, so state accumulates while the container runs. There are two ways to get back to the initial state:

```bash
# Restore the built-in base state without restarting the container
curl -X POST http://localhost:3000/api/debug/database/restore-base

# Or recreate the container from the image
docker compose down && docker compose up -d --wait
```

### Without Docker (fallback)

Requires [Node.js](https://nodejs.org/) 22 or newer.

```bash
git clone https://github.com/jaktestowac/rolnopol.git .app
git -C .app checkout 02751a9497d28817b7a0071bdc50e9d8549585ac
npm --prefix .app ci
npm --prefix .app start
```

The `.app/` directory is git-ignored.

## Demo accounts

Rolnopol ships with pre-configured demo users, for example:

| Email                        | Password      | Notes                  |
| ---------------------------- | ------------- | ---------------------- |
| `demo@example.com`           | `demo123`     | account with seed data |
| `emptyuser@rolnopol.demo.pl` | `demoPass123` | account with no data   |

The full list is in the [Rolnopol README](https://github.com/jaktestowac/rolnopol#demo-credentials).

## Project setup

```bash
npm ci                          # install dependencies (also installs the Git pre-commit hook)
npx playwright install chromium # install the browser used by UI tests
```

## Test suites

| Project       | File                                    | What it tests                                                                                                                                                                            |
| ------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui`          | `tests/ui/farm-setup.spec.ts`           | register → log in → add field → add cows, goats and sheep to the field → add two staff members and assign them → farm overview lists everything                                          |
| `ui`          | `tests/ui/marketplace.spec.ts`          | seller offers a field, buyer buys it, ownership and both balances change; purchase blocked with "Insufficient funds", balance unchanged, finance page available; offers filtered by text |
| `ui`          | `tests/ui/farm.spec.ts`                 | fields created through the API are listed on the farm page                                                                                                                               |
| `ui`          | `tests/ui/financial.spec.ts`            | income added through the API is the latest transaction and sets the balance; history filtered by transaction type                                                                        |
| `api`         | `tests/api/user-data.spec.ts`           | profile for every role; data of the logged-in user only; balance equals the sum of transactions; empty account; each worker on its own account                                           |
| `api`         | `tests/api/marketplace.spec.ts`         | purchase without funds rejected, balance and history unchanged; users do not see their own offers, others do                                                                             |
| `api`         | `tests/api/authorization.spec.ts`       | protected endpoints without a token and with a forged token; user token rejected by the admin API; admin sees all accounts                                                               |
| `mocked`      | `tests/mocked/alerts.spec.ts`           | alerts rendered from the API, filters, empty state, celebration banner behind a feature flag, 5 kinds of invalid responses, HTML in error messages (known bug)                           |
| `mocked`      | `tests/mocked/commodities.spec.ts`      | for `withData` and `empty` users: prices and portfolio; error, empty and malformed responses (one known bug)                                                                             |
| `environment` | `tests/environment/healthcheck.spec.ts` | the selected environment answers `GET <baseUrl>/api/v1/healthcheck` with 200; `api`, `ui` and `mocked` depend on it, so when it fails they do not run                                    |

The first three UI scenarios are the ones listed in the application's documentation (`/docs.html#e2e-scenarios`); the farm, financial and offer filter tests prepare their data through the API and check it in the UI. API tests fail when any call is slower than `apiResponseBudgetMs` (500 ms locally); the whole `api` project runs in a few seconds.

**Environment check.** The `environment` project runs first: `api`, `ui` and `mocked` list it in `dependencies`, so `npm run test:api` also runs it, and when the environment does not answer, Playwright marks the check as failed and the other tests as "did not run" instead of failing each of them with a timeout. The message names the environment, the URL and the reason, e.g. `Environment "qa" is down: GET https://qa.rolnopol.example/api/v1/healthcheck`, received `getaddrinfo ENOTFOUND qa.rolnopol.example`. `--no-deps` skips the check. Details: [Architecture](./docs/ARCHITECTURE.md).

## Running tests

Start the application first (see [above](#with-docker-recommended)), then:

| Command                 | What it runs                                                                                                                                                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run app:up`        | starts the application under test in Docker and waits until it is healthy                                                                                                         |
| `npm run app:down`      | stops and removes the application container                                                                                                                                       |
| `npm run app:logs`      | follows the application logs                                                                                                                                                      |
| `npm test`              | all projects                                                                                                                                                                      |
| `npm run test:api`      | project `api`: REST API tests                                                                                                                                                     |
| `npm run test:ui`       | project `ui`: end-to-end UI tests (Chromium)                                                                                                                                      |
| `npm run test:mocked`   | project `mocked`: UI tests with mocked API responses (Chromium)                                                                                                                   |
| `npm run report`        | opens the HTML report of the last run                                                                                                                                             |
| `npm run report:allure` | builds the Allure report of the last run as one file, `allure-report/index.html`, which opens without a server; each build adds the run to the local history in `allure-history/` |

Every project can be run on its own, and tests always run **in parallel** (`fullyParallel`), both across and within files. The number of workers equals the number of CPU cores, capped at the size of the account pool (see [Test accounts](#test-accounts)).

Useful Playwright options can be passed after `--`:

```bash
npm run test:ui -- --grep @e2e       # only tests tagged @e2e
npm run test:ui -- --headed          # watch the browser
npm run test:ui -- --workers=1       # run sequentially
```

## Environments and configuration

### One file per environment

Every environment is a single JSON file in [`src/config/envs/`](./src/config/envs), named after the environment. [`local.json`](./src/config/envs/local.json) points to the application on `localhost`. [`qa.json`](./src/config/envs/qa.json) is a sample of a shared environment with made-up data: its address uses the reserved `.example` domain, which never resolves, so it shows how a run against an environment that is down is handled. Its passwords are made up too and written in the file, so it runs without secrets; a real environment uses `${VARIABLE}` placeholders (see [Adding an environment](#adding-an-environment-dev-qa-)). `local.json`:

```json
{
  "baseUrl": "http://localhost:3000",
  "apiResponseBudgetMs": 500,
  "syntheticToken": "rolnopol-local-synthetic-token",
  "users": {
    "withData": { "email": "demo@example.com", "password": "demo123" },
    "empty": { "email": "emptyuser@rolnopol.demo.pl", "password": "demoPass123" },
    "pool": [{ "email": "test@example.com", "password": "brownPass123" }]
  },
  "admin": { "username": "superadmin", "password": "SuperPass1234" }
}
```

| Key                   | Meaning                                                                                                              |
| --------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `baseUrl`             | URL of the application; the REST API is always at `<baseUrl>/api`, so the configuration derives it (`config.apiUrl`) |
| `apiResponseBudgetMs` | the longest accepted response time of an API call in API tests                                                       |
| `syntheticToken`      | optional; sent as `X-Synthetic-Token` with every request (see below)                                                 |
| `users`               | test accounts by role (see [Test accounts](#test-accounts))                                                          |
| `admin`               | administrator account                                                                                                |

The file is validated when tests start. A missing key or a wrong value (e.g. an invalid URL or email) stops the run with a message that names the file and the field.

### Rate limits and the synthetic token

Rolnopol limits requests per IP address (100 per 30 s for most of the API). Parallel scenarios that create users and data exceed that limit and get `429 Too many requests`. The application lets verified test traffic skip the limiter: a request with the header `X-Synthetic-Token` equal to the server's `SYNTHETIC_TOKEN` is classed as `synthetic_verified`.

- `docker-compose.yml` starts the application with `SYNTHETIC_TOKEN` (default `rolnopol-local-synthetic-token`, can be overridden with the variable of the same name) and mounts `docker/feature-flags.ini`, which pins the `syntheticMonitoringEnabled` flag on.
- `local.json` holds the same token as `syntheticToken`; Playwright sends it with every request from the browser and from the API clients (`extraHTTPHeaders`).
- On a shared environment, put the token in a secret and reference it with `"syntheticToken": "${SYNTHETIC_TOKEN}"`, or leave the key out to run without it.

### Selecting an environment

The environment is selected with the `ENV` variable, which is the name of the file without `.json`. The default is `local`.

```bash
npm test               # src/config/envs/local.json
ENV=qa npm test        # src/config/envs/qa.json
ENV=dev npm run test:api
```

`ENV` can also be set in a `.env` file (see [`.env.example`](./.env.example)). An unknown name lists the available environments: `Unknown ENV "staging". Available envs: local, qa.`

To try the sample `qa` environment:

```bash
ENV=qa npm run test:api   # environment check fails, 24 tests did not run
```

The optional `BASE_URL` variable overrides the address of any environment without editing its file (the API follows it at `<BASE_URL>/api`):

```bash
BASE_URL=http://localhost:3001 npm test
```

### Adding an environment (dev, qa, ...)

The setup is ready for further environments; adding one requires no code changes:

1. Copy `src/config/envs/local.json` to `src/config/envs/<name>.json`, e.g. `qa.json`.
2. Set its URLs, accounts and response time budget.
3. Run with `ENV=qa npm test`.

**Secrets are not committed.** Any value can be a `${VARIABLE}` placeholder, filled in from the environment when tests start:

```json
{
  "baseUrl": "https://qa.rolnopol.example",
  "apiResponseBudgetMs": 1000,
  "admin": { "username": "qa-admin", "password": "${QA_ADMIN_PASSWORD}" }
}
```

Placeholder values are read from the shell or from `.env` / `.env.<name>` files (git-ignored). A missing variable stops the run with `Missing environment variable "QA_ADMIN_PASSWORD" required by src/config/envs/qa.json.`

To run the environment in the `Tests` workflow:

1. Add its name to the `env` options in `.github/workflows/tests.yml`.
2. The environment must already be running and reachable from GitHub's runners: for any `env` other than `local` the workflow skips **Start application under test** and the tests go to the URLs from `src/config/envs/<name>.json`. The seeded accounts of the roles (`withData`, `empty`, `pool`, `admin`) must exist there.

### Test accounts

Tests use the accounts that ship with Rolnopol's seed data; tests choose one with `test.use({ apiAs: role })` (API) or `test.use({ loggedInAs: role })` (browser), where the role is `withData`, `empty` or `worker`, and the report shows the account each test used. New accounts are created only where a scenario needs them: registration is the scenario itself, and the marketplace sale needs two users with a known state. They are deleted after the test, so the application's data does not grow with every run. Every environment defines the same **roles**, so a test asks for a role, not for a specific email:

| Role             | Purpose                                     | Local account                    |
| ---------------- | ------------------------------------------- | -------------------------------- |
| `users.withData` | read-only scenarios on an account with data | `demo@example.com`               |
| `users.empty`    | empty-state scenarios                       | `emptyuser@rolnopol.demo.pl`     |
| `users.pool`     | scenarios that modify data                  | all other usable seeded accounts |
| `admin`          | admin API (`adminApi` fixture)              | `superadmin`                     |

**Parallel execution:** each Playwright worker gets its own account from `users.pool`, and the number of workers is capped at the pool size. Tests that change data never touch the same account at the same time. Rolnopol keeps one session per user, so `withData` and `empty`, used by many workers at once, are logged in only once per run by a global setup and every test reuses that session (see [Shared sessions](docs/ARCHITECTURE.md#shared-sessions)).

The accounts in `src/config/envs/local.json` are not typed in by hand. `npm run users:sync` downloads them from Rolnopol's seed data (`data/database-base-state.json`, the state the application is reset to) at the revision the Docker image is built from (`ROLNOPOL_REF` in `docker-compose.yml`). Inactive accounts and accounts marked as `protected` in Rolnopol (login rejected by design) are skipped. Run it again after changing `ROLNOPOL_REF`:

```bash
npm run users:sync
```

These are public demo accounts of Rolnopol, so `local.json` is committed.

## Test reports

| Report                                | How to get to it                                                                                                  | When to use it                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Allure report on GitHub Pages**     | open https://tom23111992.github.io/rolnopol_tests/, or the link in the **Summary** of a `Tests` run               | the latest CI run in the browser, nothing to download; with the history of the last 20 runs |
| Allure report of a given run          | **Actions → Tests →** the run → **Artifacts → `allure-report`**, unzip, open `index.html`                         | any run of the last 14 days, not only the latest                                            |
| Playwright HTML report of a given run | **Artifacts → `playwright-report`**, unzip, run `npx playwright show-report <folder>` (needed to open the traces) | Playwright's own view and the trace viewer                                                  |
| Local reports                         | after `npm test`: `npm run report` (Playwright HTML), `npm run report:allure` and open `allure-report/index.html` | your own runs                                                                               |

The page on GitHub Pages always shows the report of the run that finished last, from any branch and environment. It changes about a minute after the run; the browser may keep the previous version for up to 10 minutes (hard refresh: Cmd+Shift+R / Ctrl+F5). The run and branch it comes from are on the **Environments** tab. A run that is cancelled, or stopped because the environment is down, does not change it.

What the Allure report contains:

- **Tree by project**: `api`, `ui`, `mocked` → test file → `describe` → test. Each test shows its status, duration, retries, tags and the account it logged in as.
- **Steps**: every test is a list of readable steps, without code lines. A browser step has a full-page screenshot of every open page at its end; the API calls named in the step are nested under it with their `request` and `response`. API tests have one step per call, `METHOD /path`, with the request and response. Passwords, tokens and cookies are masked.
- **Before hooks**: data prepared through the API before a scenario (created users, fields, top-ups) is shown under _Before Hooks_, not as scenario steps.
- **Trace**: browser tests have the Playwright trace attached (open it in https://trace.playwright.dev or with `npx playwright show-trace`).
- **Environments** tab: one environment named after `ENV` (e.g. `local`) holding all tests, with its variables: base and API URLs, browser, Playwright and Node.js versions, and in CI the branch, commit and a link to the run. The same values are listed in the metadata on the report's overview.
- **History and trends**: the results of the last 20 CI runs, as trend charts and as the previous results of each test, which shows since when a test fails and whether it is flaky. Only results are kept for older runs, not their screenshots or requests.

## Continuous integration

### Lint (`lint.yml`)

Runs on every pull request: ESLint (`npm run lint`), the TypeScript compiler (`npm run typecheck`) and Prettier (`npm run format:check`), the same checks as the pre-commit hook, for the whole repository.

### Tests (`tests.yml`)

Runs on every pull request to `main` with the default inputs (except for pull requests that change only documentation), and manually: **Actions → Tests → Run workflow**, where the inputs below can be changed. Pull request runs publish their reports as artifacts but do not change the report on GitHub Pages.

A pull request runs only the tests affected by its changes (`playwright test --only-changed`, compared with the base branch): the changed spec files and every spec that imports a changed file, directly or through other files. A change in a spec runs only that spec; a change in `src/` usually runs everything, since every test imports `@fixtures`, which imports all page objects and API clients. Changes that Playwright cannot trace through imports run all tests: the Playwright config, `package.json` and the lockfile, `.nvmrc`, `tsconfig.json`, the Docker files, `tests.yml`, the environment files in `src/config/envs/` and the global setups (`FULL_RUN_PATHS` in the workflow). A pull request that affects no test (e.g. only the ESLint config or `lint.yml`) runs no test jobs. The run summary says which files were selected. Manual runs always run all tests.

Each run is named after what it tests, so runs are told apart in the **Actions** list: `Tests · qa · main · 3 shards × 4 workers` for a manual run, `Tests · local · PR #7 <title>` for a pull request. A new commit pushed to a pull request cancels the run of the previous commit; manual runs never cancel each other, so the same branch can be tested on several environments at the same time. Only their **Merge reports** jobs wait for each other (concurrency group `allure-pages`), so each one restores the Allure history published by the previous one and no run is lost from it. When a third run finishes while one is waiting, GitHub cancels the waiting one, whose test jobs and their blob reports are still there.

| Input     | Default | Meaning                                                                                                                                                                                                                                                               |
| --------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `env`     | `local` | environment (`ENV`), i.e. `src/config/envs/<env>.json`; `local` starts the application in each job, any other env is an already running environment (see [Adding an environment](#adding-an-environment-dev-qa-)); `qa` is the sample environment that is always down |
| `shards`  | `3`     | runners for `ui` and `mocked` when the project has more than 20 tests (1–10)                                                                                                                                                                                          |
| `workers` | `4`     | Playwright workers on each runner: a number, or `auto` for one per CPU core of the runner (at most the size of `users.pool`)                                                                                                                                          |

How it runs:

1. **Prepare matrix** validates the inputs and, for any `env` other than `local`, runs the environment check (`playwright test --project=environment`). When the environment is down, the run summary says so (`Environment qa is down`, with the URL and the reason), the job fails and no test job or report is started. For `local` the application is started and checked in each test job (`docker compose up --wait` waits for its healthcheck). Then it counts the tests of each project (`playwright test --list`) and builds the list of jobs: one job per project, so `api`, `ui` and `mocked` are reported and rerun separately. Only the browser projects listed in `SHARDED_PROJECTS` (`ui`, `mocked`) are split further, and only when they have more than 20 tests (`MAX_TESTS_WITHOUT_SHARDING`): into `shards` runners, but never more runners than tests. Each job costs about 40 s of setup (application image, `npm ci`, Playwright image), more than most projects need for their tests, hence the high threshold. With the current 50 tests nothing is split and 3 jobs run. The split is written to the run summary.
2. **Test** runs one job per project or shard, all at the same time. Each job prints the runner's CPU cores and memory to the run summary, starts its own copy of the application (`docker compose up`, only for `env: local`; any other environment is already running and is only tested), runs `playwright test --project=<project> --no-deps --shard=<n>/<total>` (`--no-deps`: the environment was already checked) and uploads a blob report. Separate GitHub runners cannot reach one application instance, so each shard of a split project starts its own. Browser projects run inside the official Playwright image (`mcr.microsoft.com/playwright:v<version>-noble`, the version taken from `@playwright/test`), which already contains Chromium and its system libraries; the image is pulled while the application image is being built, so no browser installation step is needed. `api` runs directly on the runner. Every job has its own application instance, so jobs never share data.
3. **Merge reports** combines all blob reports (`playwright.merge.config.ts`) into one HTML report and one JUnit file, published as the `playwright-report` artifact, builds the Allure report, published as the `allure-report` artifact (both kept 14 days) and on GitHub Pages, and writes the test summary. The Pages site holds only the report of the latest run, from any branch: the job force-pushes it to the `gh-pages` branch as a single commit, so the branch does not grow with every run. Pages gets the multi-file version of the Allure report (`ALLURE_TARGET=site`), which loads screenshots and traces only when a step is opened, instead of the single file of about 70 MB that the artifact keeps for opening from disk. The Allure history is kept next to it, in `history/history.jsonl` on `gh-pages`: the job restores it before building the report and publishes it again with the new run added, so the report shows trends and the results of each test in the last 20 runs (`historyLimit` in `allurerc.mjs`), without keeping their screenshots or requests. Runs from all branches go into the same history.

**Why 4 workers.** A worker is one Playwright process running one test at a time. GitHub's standard hosted runners for public repositories have 4 CPU cores and 16 GB of memory, so 4 workers use the whole runner, where the old value of 2 left half of it idle. GitHub does not guarantee this: private repositories get 2 cores, and on such a runner 4 workers compete for the CPU. The **Runner resources** step shows the cores each job actually had; with `workers: auto` Playwright uses `os.availableParallelism()`, so the number follows whatever runner the job gets. The cap at the size of `users.pool` (12 accounts) keeps every worker on its own account.

Where to see the results on GitHub:

| Place                                                       | What it shows                                                                                                                                                  |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Run page → **Summary**                                      | totals (passed / failed / flaky / skipped, wall time), a table per project, failed and flaky tests first, every test with its duration, retries and location   |
| Log of a test job → step **Run tests**                      | each test of that shard with ✓ / ✘ and its duration (`list` reporter)                                                                                          |
| Run page → **Annotations**                                  | failed tests with the error message and file/line (`github` reporter)                                                                                          |
| Artifact `playwright-report`                                | full HTML report (open `index.html`), JUnit XML                                                                                                                |
| Artifact `allure-report`                                    | Allure report in one file (open `index.html`): tests grouped by project, steps with screenshots, requests and responses inside them                            |
| GitHub Pages: https://tom23111992.github.io/rolnopol_tests/ | the same Allure report of the latest run, opened in the browser without downloading, with the history of the last 20 runs; the link is also in the run summary |
| Allure → **Environments**                                   | the environment of the run with its URLs, browser, Playwright and Node.js versions, and in CI the branch, commit and a link to the run                         |

The summary can be produced locally from any JSON report:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=results.json npx playwright test --reporter=json
npm run report:summary -- results.json
```

The same run locally, for one shard:

```bash
npx playwright test --project=ui --shard=1/3 --workers=2
```

### Dependency updates

Dependabot (`.github/dependabot.yml`) checks npm packages and GitHub Actions weekly and opens grouped pull requests (Playwright, Allure, lint and types, actions), so each update is checked by the lint and test workflows before it is merged. `@types/node` stays on the major version of the Node.js in `.nvmrc`. Major versions of `typescript` are skipped until `typescript-eslint` supports them (its peer range is `<6.1.0` in 8.74); remove the rule once it does.

## Code quality

| Command                | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `npm run lint`         | ESLint (type-aware rules + Playwright plugin) |
| `npm run lint:fix`     | ESLint with auto-fix                          |
| `npm run format`       | formats all files with Prettier               |
| `npm run format:check` | checks formatting                             |
| `npm run typecheck`    | TypeScript compiler, no output                |

A **pre-commit hook** (Husky + lint-staged) runs ESLint and Prettier on staged files and blocks the commit if any check fails. The rules are described in [Architecture › Code quality rules](./docs/ARCHITECTURE.md#code-quality-rules).

## Troubleshooting

| Problem                                    | Solution                                                               |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| `port is already allocated` on port 3000   | Another process uses the port. Stop it, or start with `APP_PORT=3001`. |
| Container is `unhealthy` or restarting     | Check `docker compose logs rolnopol`.                                  |
| Old application version after a ref change | Rebuild the image: `docker compose up -d --build --wait`.              |
