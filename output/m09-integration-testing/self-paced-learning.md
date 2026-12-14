# M09 Self-Paced Learning — Integration Testing with Jest + Supertest (Task API v4)

A self-paced lab for Module 9. You will turn the M08 Task API (v3) into v4 by proving it with isolated integration tests against a real Express app and a real SQLite database, then adding `PATCH /tasks/:id/complete` test-first.

Everything here is derived from `output/m09-integration-testing/EVIDENCE.md` (the real build). Do the work yourself; use the evidence only to compare outcomes. This module does **not** include a reference solution.

## How to use this

- **Time:** ~8 hours (Week 4, Days 1–2 per brief).
- **Prereqs:** M08 Task API v3 in `task-api/` (real app factory `createApp()`, Prisma/SQLite, Zod validation, existing Jest/Supertest setup). Read `modules/m09-integration-testing/brief.md` and `modules/m09-integration-testing/tasks.md`.
- **Rules:** Use the pinned runtime (`task-api/.nvmrc` = Node 24). Tests must hit the exported app and a real SQLite test database — never mock Prisma. Run with `--runInBand` (SQLite single writer). Do not commit secrets or `*.db` files. If `@swc/jest` fails with the Prisma-generated client in ESM mode, apply the brief fallback order and record which one you needed: (1) `ts-jest` (TS 7 side-by-side setup), (2) TS 6 for tests only, (3) CommonJS (`"type":"module"` removed).
- **Evidence habit:** after each exercise, append the command you ran and its real output to your own notes/EVIDENCE (do not invent numbers).

## Baseline (what EVIDENCE started from)

On `main @ b37e462` (Node v24.22.3 pinned, machine default v26.13.0) the project had Jest 30 / Supertest 7 / `@swc/jest` and 4 suites / 29 tests passing. But the test helper resolved `DATABASE_URL` to `file:./dev.db` (dotenv loaded `.env` before the helper default), so tests were not isolated. A native `better-sqlite3` ABI mismatch (built for a different Node) required `npm rebuild better-sqlite3` on the pinned runtime.

---

## Exercise 1 — Prove the isolation bug, then force a real test DB (maps to Setup/Research)

**Goal:** Make the suite use a dedicated `test.db` (not `dev.db`), migrated from Prisma migrations, before any app module reads config.

**Concepts to review:** Jest `setupFiles` vs module import order; `dotenv/config` side effects; Prisma 7 `migrate deploy` with `--config prisma7.config.ts`; SQLite single-writer (`--runInBand`).

**Steps**
1. On the pinned runtime, confirm the baseline and where config actually points:
   ```bash
   export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"
   cd task-api
   node -v
   npm ls jest supertest @swc/jest --depth=0
   ls *.db
   node -e 'import("./tests/helpers/app.ts").then(() => import("./src/config.ts")).then(({ config }) => console.log(config.DATABASE_URL))'
   ```
   (EVIDENCE showed `file:./dev.db` even though the helper tried to default to `test.db`.)
2. Create `tests/helpers/env.ts` that exports `TEST_DATABASE_URL = "file:./test.db"` and `applyTestEnv()` which sets `NODE_ENV=test`, `LOG_LEVEL=error` (default), and **forces** `DATABASE_URL=TEST_DATABASE_URL`.
3. Create `tests/setup-env.ts` that imports and calls `applyTestEnv()`. Wire it in `jest.config.js` as `setupFiles: ["<rootDir>/tests/setup-env.ts"]` so it runs before test modules import the app.
4. Create `tests/global-setup.ts` that applies the env, deletes stale `test.db` / `test.db-journal` / `test.db-wal` / `test.db-shm`, then runs `prisma migrate deploy --config prisma7.config.ts` against `file:./test.db` (inherit stdio). Wire `globalSetup` in `jest.config.js`.
5. Remove the inline env mutation from `tests/helpers/app.ts` (keep it exporting `createApp()` only).
6. Run the suite:
   ```bash
   export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"
   cd task-api && rm -f test.db test.db-journal test.db-wal test.db-shm && npm test
   ```

**Self-check**
- The run shows Prisma applying the 3 migrations to `test.db` and then `Test Suites: 4 passed, 4 total` / `Tests: 29 passed, 29 total` (baseline count).
- `test.db` exists; the suite did not rely on `dev.db`.

**Done criteria**
- `setupFiles` forces the test DB before dotenv/app load; `globalSetup` deploys migrations to a clean `test.db`.

**Stretch**
- Add a guard that throws if `DATABASE_URL` does not point at `test.db` during tests.

---

## Exercise 2 — Centralise FK-safe reset and prove random-order safety (maps to Setup/Build)

**Goal:** Eliminate per-suite DB reset drift so tests are isolated regardless of execution order.

**Concepts to review:** foreign-key-safe delete order; `beforeEach`/`afterAll`; why shared mutable DB state causes flaky tests; `--runInBand`.

**Steps**
1. Create `tests/helpers/db.ts` exporting `resetDatabase()` that deletes in FK-safe order `taskTag -> task -> tag -> user`, then recreates the baseline user (`id: 1`, email/name fixed). Export `disconnectDatabase()` that calls `prisma.$disconnect()`.
2. (Optional) Create `tests/helpers/factories.ts` for small builders (`createUser`, `createTask`) so tests read as Arrange-Act-Assert.
3. Refactor `tests/tasks.test.ts` and `tests/validation.test.ts` to use the shared helpers (remove duplicated local reset functions).
4. Run:
   ```bash
   export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"
   cd task-api && npm test
   ```

**Self-check**
- No suite defines its own ad-hoc reset; all DB-using suites reset via the same helper.
- The full suite still passes (29+ tests at this point).

**Done criteria**
- One FK-safe reset path is shared; tests disconnect cleanly.

**Stretch**
- Make a test intentionally depend on another test's leftover row, watch it fail under `--randomize`, then fix it by resetting state.

---

## Exercise 3 — Add `PATCH /tasks/:id/complete` test-first (maps to Build/TDD)

**Goal:** Practice red -> green -> refactor on a real endpoint without breaking existing `completedAt` rules.

**Concepts to review:** TDD; Supertest against the exported app; Zod param validation; Prisma status/`completedAt` transition semantics.

**Steps**
1. **Red:** create `tests/tasks-complete.test.ts` with 4 cases (all against the real app + reset DB): (a) marks a task done and sets `completedAt`, (b) is idempotent when already done (same `completedAt`), (c) returns 404 + standard envelope for a missing task, (d) returns 400 `VALIDATION_ERROR` with `details` for an invalid id. Run:
   ```bash
   export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"
   cd task-api && node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand tests/tasks-complete.test.ts
   ```
   Confirm it fails because the route is missing (EVIDENCE: 4 failed, 404).
2. **Green (minimal):** add `completeTask(id)` in `src/services/tasks.service.ts` by delegating to `updateTask(id, { status: "done" })` (reuses the existing `completedAt` transition). Add `completeTaskHandler` in `src/handlers/tasks.handlers.ts` (validate params with `taskParamsSchema`, return `taskResponseSchema`). Register `PATCH /:id/complete` in `src/routes/tasks.ts` **before** `PATCH /:id`. Re-run the same command and confirm 4 pass.
3. **Refactor:** keep the delegation (no duplicated transition logic); keep handlers thin and schemas Zod-owned.

**Self-check**
- Red run shows 4 failures (404). Green run shows `1 passed, 1 total` / `4 passed, 4 total`.
- Completing an already-done task does not change `completedAt`.

**Done criteria**
- The endpoint exists, is validated, uses the standard envelope on errors, and was proven test-first.

**Stretch**
- Add a test that `PATCH /:id/complete` on a task owned through a missing FK path still maps errors through the central handler (only if your API surface allows it).

---

## Exercise 4 — Cover error paths, enforce coverage, and prove order-independence (maps to Build/Verify)

**Goal:** Reach the module bar: 25+ integration tests, every endpoint/error path covered, >=80% routes/services coverage, and the suite stable under `--randomize`.

**Concepts to review:** what to test in an API (happy + 400/404/409/malformed JSON + middleware/envelope invariants); coverage thresholds; flaky tests from shared state/order; CI gate ordering.

**Steps**
1. Add tests (real app + real DB) for: pagination meta past the last page, `q` filter empty result, invalid sort 400, malformed JSON -> `MALFORMED_JSON` envelope (no stack leak), unknown route 404 envelope, and a forced 500 proving the error handler never leaks stack/internal message. Keep P2002/P2003 mapping assertions.
2. Configure coverage in `jest.config.js`: `collectCoverageFrom` for `src/routes/**/*.ts`, `src/services/**/*.ts`, `src/handlers/**/*.ts` (exclude generated), 80% thresholds, `text` + `lcov` reporters. Add scripts:
   ```json
   "test:coverage": "node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --coverage",
   "test:randomize": "node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --randomize"
   ```
3. Run the gates:
   ```bash
   export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"
   cd task-api
   npm test
   npm run test:coverage
   npm run test:randomize
   npm run lint
   npm run format:check
   npm run build
   ```
4. Update `.github/workflows/ci.yml` to run `npm ci -> npm run db:generate -> npm run typecheck -> npm run lint -> npm run format:check -> npm test -> npm run test:randomize -> npm run test:coverage` with `DATABASE_URL=file:./test.db` (and `HUSKY=0`). Add the workflow badge to `task-api/README.md`.

**Self-check (compare to EVIDENCE)**
- `npm test` passes (EVIDENCE: 6 suites, 40 tests).
- `npm run test:coverage` meets thresholds (EVIDENCE: routes/handlers 100%; services 100/95.23/100/100; total 40 tests).
- `npm run test:randomize` passes (EVIDENCE seed `-1886551904`).
- `npm run lint`, `npm run format:check`, `npm run build` exit 0.

**Done criteria**
- >=25 integration tests, >=80% coverage on routes/services, random-order pass, CI workflow configured, badge added.

**Stretch**
- Add a Bruno request for `PATCH /api/v1/tasks/:id/complete` and note the one thing Bruno can't assert that Supertest can (the automated envelope/stack-leak checks).

## Submission checklist

- [ ] `test.db` is created/migrated by globalSetup; no test uses `dev.db`.
- [ ] Tables reset in FK-safe order; suite runs with `--runInBand`.
- [ ] 25+ integration tests cover happy paths + 400/404/409 + malformed JSON + middleware/error envelope.
- [ ] `PATCH /tasks/:id/complete` was added test-first (you can show the red and green output).
- [ ] `npm run test:coverage` shows >=80% for routes/services.
- [ ] `npm run test:randomize` passes.
- [ ] `lint`, `format:check`, `build` pass on Node 24.
- [ ] CI workflow/badge updated (green PR evidence requires your own PR).
