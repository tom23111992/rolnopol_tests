# rorlnopol_tests

End-to-end test automation framework for the [Rolnopol](https://github.com/jaktestowac/rolnopol) web application, built with [Playwright](https://playwright.dev/) and TypeScript.

> **Status:** work in progress. Sections about the framework architecture and the test suites will be added as the framework is built.

## Table of contents

- [Prerequisites](#prerequisites)
- [Running the application under test](#running-the-application-under-test)
  - [With Docker (recommended)](#with-docker-recommended)
  - [Changing the application version](#changing-the-application-version)
  - [Resetting application data](#resetting-application-data)
  - [Without Docker (fallback)](#without-docker-fallback)
- [Demo accounts](#demo-accounts)
- [Project setup](#project-setup)
- [Project structure](#project-structure)
- [Test design](#test-design)
  - [Test suites](#test-suites)
- [Running tests](#running-tests)
- [Environments and configuration](#environments-and-configuration)
  - [One file per environment](#one-file-per-environment)
  - [Selecting an environment](#selecting-an-environment)
  - [Adding an environment (dev, qa, ...)](#adding-an-environment-dev-qa-)
  - [Test accounts](#test-accounts)
- [Continuous integration](#continuous-integration)
  - [Lint (`lint.yml`)](#lint-lintyml)
  - [Tests (`tests.yml`)](#tests-testsyml)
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
docker compose logs -f rolnopol   # follow application logs
docker compose down               # stop and remove the container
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

## Project structure

```
.
├── .github/workflows/
│   ├── lint.yml                # ESLint on every pull request
│   └── tests.yml               # manually triggered test run (matrix + sharding)
├── docker/Dockerfile           # image of the application under test (pinned revision)
├── docker-compose.yml          # starts the application under test
├── scripts/
│   ├── sync-test-users.mts     # refreshes test accounts in src/config/envs/local.json
│   └── test-summary.mts        # Markdown summary of a JSON test report (used in CI)
├── src/
│   ├── config/
│   │   ├── envs/               # one JSON file per environment, selected with ENV
│   │   │   └── local.json
│   │   ├── env.schema.ts       # schema of an environment file
│   │   └── index.ts            # loads, resolves and validates the selected environment
│   ├── data/                   # test data (inputs and expected messages)
│   ├── fixtures/               # Playwright fixtures: page objects, worker account
│   └── pages/                  # Page Object Model
│       ├── components/         # parts shared by many pages (header, notifications)
│       ├── base.page.ts
│       ├── login.page.ts
│       └── profile.page.ts
├── tests/
│   ├── api/                    # Playwright project "api"
│   ├── ui/                     # Playwright project "ui"
│   └── mocked/                 # Playwright project "mocked"
├── playwright.config.ts
├── eslint.config.mjs
├── tsconfig.json
└── .env.example
```

## Test design

Tests follow the **Page Object Model**. A test describes the user's intent; it never contains selectors or URLs:

```ts
test('user logs in and lands on own profile', async ({
  page,
  loginPage,
  profilePage,
  workerUser,
}) => {
  await loginPage.login(workerUser);

  await expect(page).toHaveURL(profilePage.urlPattern);
  await expect(profilePage.email).toHaveText(workerUser.email);
});
```

| Layer         | Location                | Responsibility                                                                                       |
| ------------- | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| Tests         | `tests/`                | scenarios and assertions                                                                             |
| Fixtures      | `src/fixtures/`         | create page objects and give each worker its own account (`workerUser`)                              |
| Page objects  | `src/pages/`            | one class per page, extending `BasePage` (`path`, `open()`, `urlPattern`); locators and actions only |
| Components    | `src/pages/components/` | UI parts reused across pages, composed into page objects                                             |
| Test data     | `src/data/`             | input data and expected messages, used for data-driven tests                                         |
| Configuration | `src/config/`           | URLs and accounts of the selected environment                                                        |

Rules:

- Locators use `data-testid` attributes provided by the application (`getByTestId`).
- Page objects expose locators and actions; assertions stay in tests (web-first `expect`).
- Imports use path aliases: `@fixtures`, `@pages`, `@config`, `@data/*`.

### Test suites

| Project  | File                     | Scenarios                                                                                                                                                             |
| -------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui`     | `tests/ui/login.spec.ts` | successful login redirects to the user's profile; wrong password and unknown email are rejected; empty password shows a validation error; empty email blocks the form |
| `api`    | `tests/api/env.spec.ts`  | smoke check of the environment: application health, every configured account can log in                                                                               |
| `mocked` | –                        | no tests yet                                                                                                                                                          |

Known application behaviour covered by the tests: the login form registers two validators for the email field under the same key, so the "Email is required" message never appears. An empty email is stopped only by the browser's native `required` validation, and the test asserts exactly that.

## Running tests

Start the application first (see [above](#with-docker-recommended)), then:

| Command               | What it runs                                                    |
| --------------------- | --------------------------------------------------------------- |
| `npm test`            | all projects                                                    |
| `npm run test:api`    | project `api`: REST API tests                                   |
| `npm run test:ui`     | project `ui`: end-to-end UI tests (Chromium)                    |
| `npm run test:mocked` | project `mocked`: UI tests with mocked API responses (Chromium) |
| `npm run report`      | opens the HTML report of the last run                           |

Every project can be run on its own, and tests always run **in parallel** (`fullyParallel`), both across and within files. The number of workers equals the number of CPU cores, capped at the size of the account pool (see [Test accounts](#test-accounts)).

Useful Playwright options can be passed after `--`:

```bash
npm run test:api -- --grep @smoke    # only tests tagged @smoke
npm run test:ui -- --headed          # watch the browser
npm run test:ui -- --workers=1       # run sequentially
```

## Environments and configuration

### One file per environment

Every environment is a single JSON file in [`src/config/envs/`](./src/config/envs), named after the environment. Today there is one, [`local.json`](./src/config/envs/local.json), which points to the application on `localhost`:

```json
{
  "baseUrl": "http://localhost:3000",
  "apiUrl": "http://localhost:3000/api",
  "allowDataReset": true,
  "users": {
    "withData": { "email": "demo@example.com", "password": "demo123" },
    "empty": { "email": "emptyuser@rolnopol.demo.pl", "password": "demoPass123" },
    "pool": [{ "email": "test@example.com", "password": "brownPass123" }]
  },
  "admin": { "username": "superadmin", "password": "SuperPass1234" }
}
```

| Key              | Meaning                                                                   |
| ---------------- | ------------------------------------------------------------------------- |
| `baseUrl`        | URL of the web UI                                                         |
| `apiUrl`         | URL of the REST API                                                       |
| `allowDataReset` | whether tests may reset the application database (`false` on shared envs) |
| `users`          | test accounts by role (see [Test accounts](#test-accounts))               |
| `admin`          | administrator account                                                     |

The file is validated when tests start. A missing key or a wrong value (e.g. an invalid URL or email) stops the run with a message that names the file and the field.

### Selecting an environment

The environment is selected with the `ENV` variable, which is the name of the file without `.json`. The default is `local`.

```bash
npm test               # src/config/envs/local.json
ENV=qa npm test        # src/config/envs/qa.json
ENV=dev npm run test:api
```

`ENV` can also be set in a `.env` file (see [`.env.example`](./.env.example)). An unknown name lists the available environments: `Unknown ENV "staging". Available envs: local.`

Two optional variables override URLs of any environment without editing its file:

```bash
BASE_URL=http://localhost:3001 npm test   # also sets apiUrl to <BASE_URL>/api
API_URL=http://localhost:3001/api npm test
```

### Adding an environment (dev, qa, ...)

The setup is ready for further environments; adding one requires no code changes:

1. Copy `src/config/envs/local.json` to `src/config/envs/<name>.json`, e.g. `qa.json`.
2. Set its URLs and accounts, and `"allowDataReset": false` for a shared environment.
3. Run with `ENV=qa npm test`.

**Secrets are not committed.** Any value can be a `${VARIABLE}` placeholder, filled in from the environment when tests start:

```json
{
  "baseUrl": "https://qa.rolnopol.example",
  "apiUrl": "https://qa.rolnopol.example/api",
  "allowDataReset": false,
  "admin": { "username": "qa-admin", "password": "${QA_ADMIN_PASSWORD}" }
}
```

Placeholder values are read from the shell, from CI secrets, or from `.env` / `.env.<name>` files (git-ignored). A missing variable stops the run with `Missing environment variable "QA_ADMIN_PASSWORD" required by src/config/envs/qa.json.`

### Test accounts

Tests use the accounts that ship with Rolnopol's seed data; no accounts are created during tests. Every environment defines the same **roles**, so a test asks for a role, not for a specific email:

| Role             | Purpose                                     | Local account                    |
| ---------------- | ------------------------------------------- | -------------------------------- |
| `users.withData` | read-only scenarios on an account with data | `demo@example.com`               |
| `users.empty`    | empty-state scenarios                       | `emptyuser@rolnopol.demo.pl`     |
| `users.pool`     | scenarios that modify data                  | all other usable seeded accounts |
| `admin`          | admin panel / admin API                     | `superadmin`                     |

**Parallel execution:** each Playwright worker gets its own account from `users.pool`, and the number of workers is capped at the pool size. Tests that change data never touch the same account at the same time.

The accounts in `src/config/envs/local.json` are not typed in by hand. `npm run users:sync` downloads them from Rolnopol's seed data (`data/database-base-state.json`, the state the application is reset to) at the revision the Docker image is built from (`ROLNOPOL_REF` in `docker-compose.yml`). Inactive accounts and accounts marked as `protected` in Rolnopol (login rejected by design) are skipped. Run it again after changing `ROLNOPOL_REF`:

```bash
npm run users:sync
```

These are public demo accounts of Rolnopol, so `local.json` is committed.

## Continuous integration

### Lint (`lint.yml`)

Runs ESLint on every pull request.

### Tests (`tests.yml`)

Started manually: **Actions → Tests → Run workflow** (available once the workflow is on the default branch).

| Input     | Default | Meaning                                                |
| --------- | ------- | ------------------------------------------------------ |
| `env`     | `local` | environment (`ENV`); for now only `local` is available |
| `shards`  | `3`     | runners per Playwright project (1–10)                  |
| `workers` | `2`     | Playwright workers on each runner                      |

How it runs:

1. **Prepare matrix** validates the inputs and builds the list of shards.
2. **Test** runs a matrix of `project × shard`, so with the defaults 9 jobs (`api`, `ui`, `mocked` × 3) run at the same time. Each job starts its own copy of the application (`docker compose up`), runs `playwright test --project=<project> --shard=<n>/<shards> --workers=<workers>` and uploads a blob report. Every job has its own application instance, so jobs never share data.
3. **Merge reports** combines all blob reports into one HTML report and one JUnit file, published as the `playwright-report` artifact (kept 14 days), and writes the test summary.

Where to see the results on GitHub:

| Place                                  | What it shows                                                                                                                                                |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Run page → **Summary**                 | totals (passed / failed / flaky / skipped, wall time), a table per project, failed and flaky tests first, every test with its duration, retries and location |
| Log of a test job → step **Run tests** | each test of that shard with ✓ / ✘ and its duration (`list` reporter)                                                                                        |
| Run page → **Annotations**             | failed tests with the error message and file/line (`github` reporter)                                                                                        |
| Artifact `playwright-report`           | full HTML report (open `index.html`), JUnit XML                                                                                                              |

The summary can be produced locally from any JSON report:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=results.json npx playwright test --reporter=json
npm run report:summary -- results.json
```

The same run locally, for one shard:

```bash
npx playwright test --project=ui --shard=1/3 --workers=2
```

## Code quality

| Command                | What it does                                  |
| ---------------------- | --------------------------------------------- |
| `npm run lint`         | ESLint (type-aware rules + Playwright plugin) |
| `npm run lint:fix`     | ESLint with auto-fix                          |
| `npm run format`       | formats all files with Prettier               |
| `npm run format:check` | checks formatting                             |
| `npm run typecheck`    | TypeScript compiler, no output                |

A **pre-commit hook** (Husky + lint-staged) runs ESLint and Prettier on staged files and blocks the commit if any check fails.

## Troubleshooting

| Problem                                    | Solution                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| `port is already allocated` on port 3000   | Another process uses the port. Stop it, or start with `APP_PORT=3001`.     |
| Container is `unhealthy` or restarting     | Check `docker compose logs rolnopol`.                                      |
| Old application version after a ref change | Rebuild the image: `docker compose up -d --build --wait`.                  |
| `Error: No tests found` for `mocked`       | The project has no tests yet; add `--pass-with-no-tests` to run it anyway. |
