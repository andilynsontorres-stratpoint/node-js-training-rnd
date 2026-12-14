# M09 EVIDENCE — Integration Testing with Jest + Supertest (Task API v4)

Build location: `task-api/` (M05+ precedent: the module folder holds artifacts only).

## T0 — Baseline (M08/v3 before M09 changes)

- when: 2026-12-14T14:45:00Z · runtime (pinned): Node v24.22.3 (`task-api/.nvmrc` = `24`) · machine default: Node v26.13.0
- branch/head: `main @ b37e462`

- command: `cd task-api && node -v && npm ls jest supertest @swc/jest --depth=0 && ls *.db`
- exit: 0
- output:
```
v24.22.3
task-api-scaffold@0.1.0 /Users/andilynson.torres/Desktop/strat-files/projects/node-js-training-rnd/task-api
├── @swc/jest@0.2.39
├── jest@30.5.2
└── supertest@7.3.2

dev.db
```

- command: `cd task-api && grep -n "DATABASE_URL" tests/helpers/app.ts .env.example .env.test`
- exit: 0
- output:
```
tests/helpers/app.ts:2:process.env.DATABASE_URL = process.env.DATABASE_URL ?? "file:./test.db";
.env.example:15:DATABASE_URL=file:./dev.db
.env.test:4:DATABASE_URL=file:./test.db
```

- command: `cd task-api && node -e 'import("./tests/helpers/app.ts").then(() => import("./src/config.ts")).then(({ config }) => console.log(config.DATABASE_URL))'` (confirm where config actually points after the helper runs)
- exit: 0
- output:
```
file:./dev.db
```
- note: the helper sets `DATABASE_URL ??= file:./test.db`, but `src/config.ts` imports `dotenv/config` at module load and `dotenv` populates `DATABASE_URL` from `.env` (`file:./dev.db`) before the helper's default applies. So the existing 29 tests run against `dev.db`, not `test.db` — the isolation bug the M09 setup must fix.

- command: `cd task-api && npm test` (first run on Node v24.22.3)
- exit: 1 (native module ABI mismatch from a prior Node v26 install)
- output (key lines):
```
Error: The module '.../node_modules/@prisma/adapter-better-sqlite3/node_modules/better-sqlite3/build/Release/better_sqlite3.node'
was compiled against a different Node.js version using NODE_MODULE_VERSION 147. This version of Node.js requires
NODE_MODULE_VERSION 137.
...
Test Suites: 2 failed, 2 passed, 4 total
Tests:       22 failed, 7 passed, 29 total
```

- command: `cd task-api && npm rebuild better-sqlite3 && npm test` (retry after rebuilding native binding for Node 24)
- exit: 0
- output (summary):
```
rebuilt dependencies successfully
...
Test Suites: 4 passed, 4 total
Tests:       29 passed, 29 total
Snapshots:   0 total
Time:        2.09 s
Ran all test suites.
```

## T1 — Test env isolation (setupFiles + helpers)

- when: 2026-12-14T14:50:00Z · runtime: Node v24.22.3
- files: `tests/helpers/env.ts`, `tests/setup-env.ts`, `tests/helpers/db.ts`, `tests/helpers/factories.ts`, `tests/helpers/app.ts` (removed inline env mutation), `tests/tasks.test.ts`, `tests/validation.test.ts`, `jest.config.js` (setupFiles/globalSetup/coverage config)
- change: forced `DATABASE_URL=file:./test.db` in Jest `setupFiles` so it wins over `.env` (dotenv loads at module import). Centralised FK-safe `resetDatabase()`/`disconnectDatabase()` so suites share one cleanup path (randomize-safe).

## T2 — Global setup migrates a clean test.db

- command: `export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"; cd task-api && rm -f test.db test.db-journal test.db-wal test.db-shm && npm test 2>&1 | grep -E "Test Suites:|Tests:|Applying migration|Ran all" | head -20`
- exit: 0
- output:
```
Applying migration `20261125000000_init`
Applying migration `20261212092025_add_completed_at`
Applying migration `20261212092104_hand_edit_completed_at_index`
Test Suites: 4 passed, 4 total
Tests:       29 passed, 29 total
Ran all test suites.
```

- command: `cd task-api && node -e '<count tasks in test.db and dev.db via Prisma adapter>'`
- exit: 0
- output:
```
test.db task count=0
dev.db task count=0
```
- note: confirms migrations ran against `test.db`; `dev.db` was not the test target (baseline proved the old helper resolved to dev.db).

## T3 — PATCH /api/v1/tasks/:id/complete (red → green)

- red command: `cd task-api && node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand tests/tasks-complete.test.ts 2>&1 | tail -25`
- exit: 1 (route not implemented; 404/404/404/404)
- output (key lines):
```
Expected: 200
Received: 404
...
Test Suites: 1 failed, 1 total
Tests:       4 failed, 4 total
```

- implementation: added `completeTask()` in `src/services/tasks.service.ts` delegating to existing `updateTask(id, { status: "done" })` (reuses completedAt transition), `completeTaskHandler` in handlers, and `PATCH /:id/complete` route registered before `PATCH /:id`.
- green command: `cd task-api && node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand tests/tasks-complete.test.ts 2>&1 | tail -10`
- exit: 0
- output:
```
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
Snapshots:   0 total
Time:        0.557 s, estimated 1 s
Ran all test suites matching tests/tasks-complete.test.ts.
```

## T4 — Coverage, random order, and quality gates

- command: `cd task-api && npm run test:coverage 2>&1 | tail -20`
- exit: 0
- output:
```
--------------------|---------|----------|---------|---------|-------------------
File                | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
--------------------|---------|----------|---------|---------|-------------------
All files           |     100 |    95.23 |     100 |     100 |                   
 handlers           |     100 |      100 |     100 |     100 |                   
  tasks.handlers.ts |     100 |      100 |     100 |     100 |                   
 routes             |     100 |      100 |     100 |     100 |                   
  health.ts         |     100 |      100 |     100 |     100 |                   
  tasks.ts          |     100 |      100 |     100 |     100 |                   
 services           |     100 |    95.23 |     100 |     100 |                   
  tasks.service.ts  |     100 |    95.23 |     100 |     100 | 50,62             
--------------------|---------|----------|---------|---------|-------------------
Test Suites: 6 passed, 6 total
Tests:       40 passed, 40 total
```
- note: routes/handlers/services all >= 80% (threshold enforced in jest.config.js). Uncovered service branches are the defensive optional-field fallbacks in `toUpdateData` that can't be hit through the validated contract.

- command: `cd task-api && npm run test:randomize 2>&1 | tail -6`
- exit: 0
- output:
```
Seed:        -1886551904
Test Suites: 6 passed, 6 total
Tests:       40 passed, 40 total
Snapshots:   0 total
Time:        2.788 s, estimated 3 s
Ran all test suites.
```

- command: `cd task-api && npm run lint && npm run format:check && npm run build`
- exit: 0 (after `prettier --write` on 3 new test files)
- output (summary):
```
> eslint .   (exit 0)
Checking formatting... All matched files use Prettier code style!
> tsc --noEmit (exit 0)
```

## T5 — CI / docs / Bruno (config changes)

- files: `.github/workflows/ci.yml` (reordered to ci→generate→typecheck→lint→format:check→test→test:randomize→test:coverage; `DATABASE_URL=file:./test.db`), `task-api/package.json` (added `test:coverage`, `test:randomize`), `task-api/.env.example` (noted test DB override), `task-api/README.md` (CI badge + test strategy + scripts), `task-api/bruno/tasks-complete.bru` (new).
- note: CI not run on GitHub from this session (no push/PR made; commit/push requires explicit `/commit`). Local gate commands pass.
