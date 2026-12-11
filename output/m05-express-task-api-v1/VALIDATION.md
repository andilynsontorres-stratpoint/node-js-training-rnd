# M05 Self-Paced Work — Validation

Validated the copied self-paced workspace at `output/m05-express-task-api-v1/self-paced-work/`.
This copy was created from `task-api/` (excluding `node_modules`, `dev.db`, `.env*`, logs); `node_modules` was symlinked to `../../../task-api/node_modules` for runnable commands, and `.env` was copied from `.env.example` for local config.

## Setup

- [x] Workspace prepared: `rsync task-api/ -> output/m05-express-task-api-v1/self-paced-work/` (excludes node_modules/db/env/logs), symlinked `node_modules`, copied `.env.example` to `.env`.

## Material commands (run in `self-paced-work/`)

### 1) Typecheck

Command:
```bash
npm run typecheck
```

Output:
```text
> task-api-scaffold@0.1.0 typecheck
> tsc --noEmit
```
Exit code: 0

- [x] PASS

### 2) Tests

Command:
```bash
npm test
```

Output (summary tail):
```text
Test Suites: 3 passed, 3 total
Tests:       20 passed, 20 total
Snapshots:   0 total
Time:        0.964 s
Ran all test suites.
```
Exit code: 0

Notes: Full Jest output includes expected pino HTTP/error logs from Supertest cases (validation 400, 404, malformed JSON, unauthorized mock-auth check). Final suite/result summary passed.

- [x] PASS

### 3) Lint

Command:
```bash
npm run lint
```

Output:
```text
> task-api-scaffold@0.1.0 lint
> eslint .
```
Exit code: 0

- [x] PASS

### 4) Format check

Command:
```bash
npm run format:check
```

Output:
```text
> task-api-scaffold@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
```
Exit code: 0

- [x] PASS

### 5) Build (type gate script)

Command:
```bash
npm run build
```

Output:
```text
> task-api-scaffold@0.1.0 build
> tsc --noEmit
```
Exit code: 0

- [x] PASS

## Not run (not material / not evidenced as runnable here)

- [ ] Bruno CLI collection run — not executed (no Bruno CLI run recorded in evidence; Bruno request/assertion files were validated as artifacts in the build).
- [ ] `npm run dev` / `npm start` long-running server — not run as a blocking validation command; API behavior covered by Supertest.

## Result

All material validation commands ran in `output/m05-express-task-api-v1/self-paced-work/` and passed (typecheck, tests, lint, format:check, build).
