# M09 Self-Paced Material — Validation

Validated on 2026-12-14 (Europe/Helsinki) by running the material commands in a fresh copy at `output/m09-integration-testing/self-paced-work/` (not the `task-api/` working build).

## Environment

- Pinned runtime: Node `v24.22.3` (`task-api/.nvmrc` = `24`, used via `export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"`).
- Machine default observed during build: Node `v26.13.0` (EVIDENCE T0).
- OS: macOS (darwin).
- Package/tooling: Jest 30.5.2, Supertest 7.3.2, `@swc/jest` 0.2.39, Prisma 7.10.1, TypeScript 7.0.2 (from package).

## Setup (fresh copy)

```bash
mkdir -p output/m09-integration-testing/self-paced-work
rsync -a --exclude node_modules --exclude '.env' --exclude '.env.*' --exclude '*.db' --exclude '*.db-journal' --exclude '*.db-wal' --exclude '*.db-shm' --exclude dist --exclude coverage --exclude src/generated task-api/ output/m09-integration-testing/self-paced-work/
ln -s "$(pwd)/task-api/node_modules" output/m09-integration-testing/self-paced-work/node_modules
cd output/m09-integration-testing/self-paced-work
export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"
npm run db:generate
```

Result: `✔ Generated Prisma Client (7.10.1) to ./src/generated/prisma in 25ms`.

## Commands run (from the material) and results

### 1) Baseline/identity (Exercise 1)
Commands:
```bash
node -v
npm ls jest supertest @swc/jest --depth=0
ls *.db
node -e 'import("./tests/helpers/app.ts").then(() => import("./src/config.ts")).then(({ config }) => console.log(config.DATABASE_URL))'
```
Output (key lines): `v24.22.3`; jest/supertest/@swc/jest present; no `*.db` in fresh copy; config resolved to `file:./dev.db` (this demonstrates the EVIDENCE T0 ordering hazard the material explains — the forced test env is applied by Jest `setupFiles` during test runs).

### 2) Full suite with clean test DB (Exercises 1–2)
Command:
```bash
rm -f test.db test.db-journal test.db-wal test.db-shm && npm test
```
Result: migrations applied to `test.db` (`20261125000000_init`, `20261212092025_add_completed_at`, `20261212092104_hand_edit_completed_at_index`), then:
```
Test Suites: 6 passed, 6 total
Tests:       40 passed, 40 total
Snapshots:   0 total
Time:        2.387 s
Ran all test suites.
```

### 3) TDD endpoint suite (Exercise 3)
Command:
```bash
node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand tests/tasks-complete.test.ts
```
Result:
```
Test Suites: 1 passed, 1 total
Tests:       4 passed, 4 total
Time:        0.512 s
```

### 4) Coverage gate (Exercise 4)
Command:
```bash
npm run test:coverage
```
Result (key lines):
```
All files           |     100 |    95.23 |     100 |     100 |
 routes             |     100 |      100 |     100 |     100 |
  health.ts         |     100 |      100 |     100 |     100 |
  tasks.ts          |     100 |      100 |     100 |     100 |
 services           |     100 |    95.23 |     100 |     100 |
  tasks.service.ts  |     100 |    95.23 |     100 |     100 | 50,62
 handlers           |     100 |      100 |     100 |     100 |
Test Suites: 6 passed, 6 total
Tests:       40 passed, 40 total
```
Routes/services/handlers all >= 80% threshold.

### 5) Random order (Exercise 4)
Command:
```bash
npm run test:randomize
```
Result:
```
Seed:        -832935385
Test Suites: 6 passed, 6 total
Tests:       40 passed, 40 total
Time:        2.714 s
```

### 6) Lint / format / typecheck (Exercise 4 / gates)
Commands:
```bash
npm run lint
npm run format:check
npm run build
```
Result: `eslint .` exit 0; Prettier `All matched files use Prettier code style!`; `tsc --noEmit` exit 0.

## Notes / caveats

- The self-paced work folder is a verification copy of the `task-api/` build (symlinked `node_modules`, generated Prisma client created locally). It is not the source of truth; the build lives in `task-api/`.
- The forced-500 middleware test intentionally emits an error log line (`INTERNAL_ERROR` / `kaboom secret` message in the server log) while asserting the HTTP response body contains no stack/internal leak — this matches the material/EVIDENCE.
- CI workflow/badge were validated by inspecting config only; no GitHub PR was opened from this session (green CI on a PR remains an external acceptance item).
- `.gitignore` added at `output/m09-integration-testing/.gitignore` to ignore `self-paced-work/` (verification copy).
