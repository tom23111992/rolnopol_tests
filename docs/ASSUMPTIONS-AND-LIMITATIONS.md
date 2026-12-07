# Assumptions and limitations

What the framework takes for granted, where it stops, and what was found in the application while writing the tests. For the design see [Architecture](./ARCHITECTURE.md); for running the tests see the [README](../README.md).

## Assumptions

### Application under test

- Tests run against Rolnopol at a **pinned revision** (`ROLNOPOL_REF` in `docker-compose.yml`, currently v1.127.0). Expected texts, page structure and API responses are those of that revision; a newer version may need the tests or `npm run users:sync` to be updated.
- The application is started from this repository with Docker Compose. It keeps its data in JSON files inside the container, so a fresh container always starts from the same seed data.
- The test instance runs with `SYNTHETIC_TOKEN` and the `syntheticMonitoringEnabled` flag pinned on (`docker/feature-flags.ini`). Requests carrying the token skip the per-IP rate limit, which parallel tests would otherwise exceed.
- Feature flags keep their default values, except the one above. Mocked tests switch flags on only in the browser.

### Accounts and data

- The seeded demo accounts exist on every environment under the same roles: `withData` (account with farm data), `empty` (no data, balance 0), `pool` (accounts for workers) and `admin`.
- `withData` has fields, animals, staff, transactions and at least one active offer; `empty` has nothing. Several API tests rely on this.
- Tests may create users and data on the environment. Every user a test creates is deleted after it; seeded accounts are only read or used for operations the application rejects.
- Test data is unique per run (UUID suffix), so tests do not depend on the state left by earlier runs.

### Environment and tooling

- Node.js 22 or newer, Docker with Compose v2, Chromium installed by Playwright.
- A new environment (dev, qa) is added as one JSON file in `src/config/envs/` and one option in the `Tests` workflow; only `local` is started by the workflow, other environments must already be running and are checked first (`environment` project). `qa.json` is a sample with made-up data on a `.example` address that never resolves; it shows the handling of an environment that is down; its passwords are made up and written in the file. A real shared environment has not been run yet.
- CI runs on GitHub-hosted `ubuntu-latest` runners; every job starts its own application instance.

## Limitations

### Scope

- **One browser.** UI and mocked tests run in Chromium only. Adding Firefox or WebKit is a new project in `playwright.config.ts`, but the tests were not checked there.
- **One environment.** Only `local` exists. The configuration supports more, but none was available to verify against.
- **No visual, accessibility or load tests.** The API response time budget checks single calls in a functional test, not behaviour under load.
- **Pages hidden by the server.** Some pages (for example `/weather.html`) are blocked on the server when their feature flag is off and return the 404 page. Browser mocks cannot help there, because the HTML never reaches the browser.

### Secrets and test accounts

- Passwords of the test accounts are kept in the environment files (`src/config/envs/<env>.json`), in plain text for `local` and the sample `qa`, or as `${VARIABLE}` placeholders filled in from the shell or a git-ignored `.env.<env>` file. The workflow passes no secrets to the tests, so in CI it can run only environments whose files need none.
- For shared environments the accounts and passwords should come from a secrets store (e.g. AWS Secrets Manager or an encrypted file in AWS S3, 1Password, HashiCorp Vault) that the framework reads through an integration: the environment file keeps only keys, for example `"withData": { "secret": "rolnopol/qa/users/with-data" }`, and the configuration fetches the users by these keys when the run starts, locally with the developer's access and in CI with the runner's identity (e.g. OIDC to AWS or a 1Password service account). Passwords would then not be in the repository, in `.env` files or in CI settings, and rotating them would need no change in the repository. This integration is not built.

### Timing

- The application is slow under parallel load: pages and form submissions take several seconds. The defaults are raised in `playwright.config.ts` to 10 s per assertion and 60 s per test, and the farm setup scenario is marked `test.slow()`.
- After registration the application redirects to the login page with a delay; the scenario waits up to 15 s. A marketplace purchase result also arrives a few seconds after confirming; tests wait up to 15 s.
- `POST /login` takes about one second. Fixtures log in once per client and the response time budget does not count logins, but every API test that needs a user pays this second once.
- On a heavily loaded machine (other processes, many workers recording traces) browser start-up and shutdown can exceed the test timeout. CI uses one worker per runner core (4 on GitHub's runners for public repositories).

### Data

- `createUser` relies on deleting users afterwards. If a run is killed, the users it created stay on the environment; they have unique emails and do not affect later runs.
- Because of the application bug described below, a newly registered user can start with the balance and the transaction history left over from a deleted one. Tests compare balances before and after an operation, or check only the latest transaction, instead of assuming a fresh account.
- API tests on seeded accounts assume nobody else changes these accounts during the run.

### CI

- The `Tests` workflow runs on pull requests and on demand, and builds the application image in every job (about 20 s). Caching the image layers would shorten the run.
- Browser tests in CI run in the Playwright image, which is pulled in every browser job while the application image is built. Its tag must match the `@playwright/test` version, so it is derived from the installed package.
- GitHub does not guarantee a number of cores: standard hosted runners for public repositories have 4, for private ones 2. CI uses 4 workers by default, which matches a public repository runner; with `workers: auto` the number of workers follows the runner instead; the application under test, not the runner, is the limit under parallel load (see Timing).
- Both reports, the Playwright HTML report (`playwright-report`) and the Allure report (`allure-report`), are published as artifacts. The Allure report is one HTML file that opens from disk without a server; it is also published on GitHub Pages (`gh-pages` branch), which keeps the full report of the latest run only and the Allure history (results, not attachments) of the last 20 runs, and is public like the repository. The history mixes runs from all branches and environments. Requests and responses in it have passwords, tokens and cookies masked.
- Runs started at the same time on different branches each publish their report; the one that finishes last is the one on GitHub Pages.
- `package-lock.json` must be generated with npm's default handling of peer dependencies. With `legacy-peer-deps=true` in a user `~/.npmrc`, npm leaves peer dependencies (e.g. `preact`, required by the Allure report) out of the lockfile and `npm ci` in CI fails with "Missing: … from lock file"; regenerate it with `npm install --legacy-peer-deps=false`.

### Reporting

- The Playwright HTML report cannot be configured to show attachments inside steps: screenshots always go to its **Screenshots** section and requests and responses to **Attachments**, with only a link in the step. This is why the Allure report was added; the HTML report stays for Playwright's own view and its Trace Viewer (see [Reporting](./ARCHITECTURE.md#reporting)).
- The Allure report embeds the traces of browser tests, so the single file in the artifact is large (about 70 MB for the current suite); GitHub Pages gets the multi-file version, which loads them on demand.
- `npm audit` reports moderate vulnerabilities in `glob` / `minimatch` used by the `allure` command line tool that builds the report. They do not reach the tests or the application; the fix needs a breaking upgrade of `allure`, which Dependabot will propose once it is released.
- UI steps show only the API calls named in `showApiCalls`. The page makes many background calls (feature flags, version, authorization) on every navigation; showing all of them would hide the ones that matter. All calls are still in the trace.
- Allure attaches to a step only what is added with `attachment()` from `allure-js-commons`; attachments added with `testInfo.attach()` or `step.attach()` appear at the test level.

## Known application behaviour

Found while writing the tests. Bugs are covered by tests marked `test.fail()`, or the tests are written so that they still check the intended behaviour.

| Area          | Behaviour                                                                                                                                                                                    | How the tests deal with it                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Notifications | the message is inserted with `innerHTML` without escaping, so HTML in an API error is rendered as markup (HTML injection)                                                                    | expected-to-fail test in `tests/mocked/alerts.spec.ts`                                                                           |
| API client    | a body that is not valid JSON with status 200 is treated as a successful empty response: the commodities page shows "No holdings yet" instead of an error                                    | expected-to-fail test in `tests/mocked/commodities.spec.ts`                                                                      |
| Users         | `DELETE /v1/users/profile` removes fields, animals and staff, but not the financial account; the next registered user gets the freed id and inherits the old balance and transaction history | marketplace scenario compares balances before and after the purchase; the financial page test checks only the latest transaction |
| Sessions      | a login invalidates the previous token of the same user (one session per user), so two tests logging in to the same account at the same time log each other out                              | `withData` and `empty` are logged in once per run by a global setup and the session is shared by all tests                       |
| Alerts page   | when loading fails, the loading placeholders stay next to the error notification                                                                                                             | asserted as the current behaviour                                                                                                |
| Farm API      | `POST /fields` and `POST /staff` accept an empty body and return 201                                                                                                                         | noted only; not part of the scenarios                                                                                            |
| Registration  | redirect to the login page happens a few seconds after the success message                                                                                                                   | the scenario waits for it (up to 15 s)                                                                                           |
