# M09 Write-Up — Integration Testing with Jest + Supertest (Task API v4)

> This module folder holds artifacts only. The build lives in `task-api/` (M05+ precedent). Evidence for every command/number below is in `output/m09-integration-testing/EVIDENCE.md`.

## What I built

Task API v4 on top of the M08/v3 `task-api/` build (baseline `main @ b37e462`, 29 passing tests across 4 suites). I added an isolated real-SQLite test setup and expanded the integration suite:

- A real test-database strategy: Jest `setupFiles` (`tests/setup-env.ts` + `tests/helpers/env.ts`) forces `DATABASE_URL=file:./test.db` before app/dotenv loads, and a Jest `globalSetup` (`tests/global-setup.ts`) deletes stale `test.db*` files and runs `prisma migrate deploy --config prisma7.config.ts` (3 migrations applied) against `file:./test.db`.
- Shared test helpers: `tests/helpers/db.ts` (`resetDatabase()` clears `taskTag -> task -> tag -> user` in FK-safe order, then seeds user id 1; `disconnectDatabase()`), `tests/helpers/factories.ts`, and `tests/helpers/app.ts` exporting the real `createApp()` (no listening port).
- New/expanded integration coverage: `tests/tasks-complete.test.ts` (4 tests) for `PATCH /api/v1/tasks/:id/complete` (TDD), `tests/tasks-extra.test.ts` (6 tests) for pagination/meta past last page, empty `q` filter, invalid sort 400, malformed JSON envelope, unknown-route envelope, and create/update/status-transition mapping branches; plus a middleware test proving a forced 500 response never leaks a stack/internal message.
- Feature (test-first): `completeTask()` in `src/services/tasks.service.ts` delegating to existing `updateTask(id, { status: "done" })` (reuses `completedAt` transition rules), `completeTaskHandler` in `src/handlers/tasks.handlers.ts`, and `PATCH /api/v1/tasks/:id/complete` registered before `PATCH /:id` in `src/routes/tasks.ts`.
- Tooling/docs: `jest.config.js` coverage config (`collectCoverageFrom` routes/services/handlers, 80% thresholds), `package.json` scripts (`test`, `test:coverage`, `test:randomize`), `.github/workflows/ci.yml` reordered to `npm ci -> db:generate -> typecheck -> lint -> format:check -> test -> test:randomize -> test:coverage` with `DATABASE_URL=file:./test.db`, README CI badge + test-strategy notes, `.env.example` test note, and `bruno/tasks-complete.bru`.

Result (Node v24.22.3, pinned; machine default v26.13.0): 6 suites / 40 tests passing; coverage 100% statements/lines/functions for routes/handlers/services, branches 100% (routes/handlers) and 95.23% (services, uncovered lines 50,62); `--randomize` passed (seed `-1886551904`). Local gates `lint`, `format:check`, `build` (`tsc --noEmit`) pass. No PR/commit was created in this session, so green-CI-on-PR is not evidenced here (workflow is updated locally).

## Why it's built this way (key decisions)

- **Why this test-database strategy, and what would break without cleanup.** The tests hit the real exported Express app and real Prisma/SQLite (`src/db.ts` singleton + `better-sqlite3` adapter) — no Prisma mocks — so behaviour includes real constraints, migrations, and error mapping. Isolation needed two fixes. (1) The baseline helper set `process.env.DATABASE_URL ??= "file:./test.db"`, but `src/config.ts` imports `dotenv/config` at module load; dotenv populated `DATABASE_URL` from `.env` (`file:./dev.db`) before the helper default applied, so the "test" suite actually resolved to `file:./dev.db` (EVIDENCE T0). Forcing the value in Jest `setupFiles` makes it win before module imports. (2) `globalSetup` removes stale `test.db/journal/wal/shm` and runs `prisma migrate deploy` so the schema is real and fresh. Without per-test cleanup, data would leak across tests/suites (duplicate rows, shifted pagination totals, false 409/404s) and `--randomize` would expose order dependence. `resetDatabase()` deletes in FK-safe order (`taskTag -> task -> tag -> user`) and reseeds user id 1 before each test; suites run `--runInBand` because SQLite allows a single writer.
- **Which toolchain fallback I actually needed.** None. The default worked: TypeScript 7 + `@swc/jest` transform + Jest 30 ESM mode (`node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand`) with the existing `moduleNameMapper` for `.ts` specifiers. `tsc --noEmit` remains the type gate. The only toolchain hiccup was environmental: the native `better-sqlite3` binding had been built for a different Node ABI (NODE_MODULE_VERSION 147 vs 137); `npm rebuild better-sqlite3` on Node v24.22.3 fixed it (EVIDENCE T0). No `ts-jest`, no TS 6 pin, no CommonJS fallback.
- **What test-first changed about `PATCH /tasks/:id/complete`.** I wrote `tests/tasks-complete.test.ts` first (4 cases: marks done + sets `completedAt`, idempotent when already done, 404 missing, 400 invalid id). The red run failed with 4x 404 because the route did not exist (EVIDENCE T3). To go green with minimal risk, the handler/service delegated to the existing `updateTask(id, { status: "done" })` instead of duplicating transition logic. That kept the M07/M08 `completedAt` rules (set on first transition to done, cleared when leaving done, stable when already done) and the existing 404/validation behaviour. The route was registered as `PATCH /:id/complete` before `PATCH /:id` so "complete" is not captured as an id.

## How to build it (teach it to the next trainee)

### Guide: set up an isolated test database for integration tests (real app, real SQLite)

1. **Prove the baseline and find the leak.** Run the existing suite on the pinned runtime and confirm where the DB config actually resolves. In this project, `tests/helpers/app.ts` set `process.env.DATABASE_URL ??= "file:./test.db"`, but importing the app loaded `dotenv/config` first; the resolved value was `file:./dev.db` (EVIDENCE T0). A "passing" suite that touches `dev.db` is not isolated.
2. **Force test env before imports.** Create `tests/helpers/env.ts` exporting `TEST_DATABASE_URL = "file:./test.db"` and `applyTestEnv()` that sets `NODE_ENV=test`, `LOG_LEVEL=error`, and `DATABASE_URL=TEST_DATABASE_URL`. Call it from `tests/setup-env.ts`, and wire `setupFiles: ["<rootDir>/tests/setup-env.ts"]` in `jest.config.js`. `setupFiles` runs before test modules import the app/config, so dotenv cannot win.
3. **Migrate a clean test DB in globalSetup.** Create `tests/global-setup.ts` that applies the same env, deletes `test.db`, `test.db-journal`, `test.db-wal`, `test.db-shm`, then runs Prisma CLI `migrate deploy --config prisma7.config.ts` with `env.DATABASE_URL = file:./test.db` (stdio inherited). Point `globalSetup` at it in `jest.config.js`. This makes a fresh clone/CI run create the schema from migrations (EVIDENCE T2 shows the 3 migrations applied).
4. **Reset data, not schema, per test.** In `tests/helpers/db.ts`, export `resetDatabase()` that deletes in FK-safe order (`taskTag`, `task`, `tag`, `user`) and reseeds the baseline user (`id: 1`) the task routes expect. Call it in `beforeEach`; call `prisma.$disconnect()` in `afterAll`. Keep `--runInBand` because SQLite has a single writer.
5. **Import the real app, no port.** `tests/helpers/app.ts` exports `createApp()`; Supertest calls `request(app)` directly. Never start `listen()`, never mock Prisma, never share mutable state between tests.
6. **Verify isolation.** Run `npm test` and confirm globalSetup migrates `test.db`; confirm the suite passes under `npm run test:randomize`. The EVIDENCE T2/T4 runs show 40/40 passing and randomize passing (seed `-1886551904`).

## Concepts worth explaining

- **Why integration tests here use a real database instead of mocks.** The Task API's value is in the real stack working together: Zod validation -> handler -> service -> Prisma -> SQLite -> error mapping -> response envelope. Mocking Prisma would prove the mocks, not the SQL constraints, migrations, FK/order rules, or P2002/P2003/P2025 mapping. A real `test.db` migrated by Prisma gives confidence that the same code paths used in dev/CI actually work, while still keeping tests local and fast (40 tests in ~2.4-3.2s on Node v24.22.3).
- **The red-green-refactor cycle (and what it changed).** Red: write a failing test that names the behaviour you want. For `/tasks/:id/complete` the 4 tests failed with 404 because the route didn't exist. Green: implement the smallest correct change — here, delegate to `updateTask` so `completedAt` rules are reused rather than reimplemented. Refactor: clean up while tests stay green (shared DB helpers, coverage/thresholds). The cycle prevented a common bug: a hand-rolled "complete" that sets status but forgets the `completedAt` transition/idempotency rules already encoded in `updateTask`.

## What tripped me up

- **The test DB was not the test DB.** The biggest trap: `process.env.DATABASE_URL ??= "file:./test.db"` in the test helper did not win because `dotenv/config` had already loaded `.env`'s `dev.db`. The suite looked fine but was using the dev database. Forcing the env in Jest `setupFiles` fixed it (EVIDENCE T0/T1).
- **Native module ABI mismatch.** Running tests on Node v24.22.3 first failed because `better-sqlite3` was compiled for Node v26 (NODE_MODULE_VERSION 147 vs 137). `npm rebuild better-sqlite3` on the pinned runtime fixed it (EVIDENCE T0).
- **Coverage exposed a schema assumption.** An extra test tried to clear fields with `null`, but `updateTaskSchema` accepts optional values (omit/undefined) rather than nullable values for description/dueDate/priority; Zod returned 400. The test was corrected to use valid contract inputs while still covering the status-transition branches (EVIDENCE T4 notes / validation log).
- **Error code naming.** The forced-500 test initially asserted `INTERNAL_SERVER_ERROR`, but the real error handler emits `INTERNAL_ERROR`; the assertion was aligned to the actual envelope.

## Checkpoint evidence

- **Suite (real app + real SQLite, globalSetup migrates test.db):** 6 suites passed, 40 tests passed (`npm test`, Node v24.22.3). See EVIDENCE T2/T4.
- **Coverage >= 80% on routes/services (and handlers):** routes 100/100/100/100; handlers 100/100/100/100; services 100/95.23/100/100 (statements/branches/functions/lines). See EVIDENCE T4.
- **Random order:** `npm run test:randomize` passed, seed `-1886551904` (also passed 5 repeated randomize runs, seeds recorded in validation). See EVIDENCE T4 / validation notes.
- **`PATCH /tasks/:id/complete` test-first:** red run 4 failed (404, missing route) -> green 4 passed after implementation. See EVIDENCE T3.
- **Green CI on PR:** not evidenced in this session (no commit/push/PR performed; repo requires explicit `/commit`). CI workflow is configured locally to run `npm ci -> db:generate -> typecheck -> lint -> format:check -> test -> test:randomize -> test:coverage`.

## What I'd do differently

- Make the test-DB isolation explicit from day one (a `setupFiles` env guard + a tiny "which DB am I using?" assertion) so a suite can never silently point at `dev.db`.
- Add a small "HTTP-triggered P2002" fixture when the API gains a unique user-facing field; right now the P2002 mapping is proven via a direct Prisma path plus the central handler, which is correct but less end-to-end than ideal.
- Run the pinned Node (`nvm use 24` / PATH) before the first test run to avoid the native-ABI rebuild detour, and record the runtime in evidence immediately (the workflow requires it).
- Keep the 500-leak test, but also consider asserting log redaction separately; the response body is the real contract, while logs are diagnostic.
