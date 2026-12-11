# M05 Write-Up — Express: Routing, Middleware & Error Handling (Task API v1)

> Source constraint: this write-up is based only on `output/m05-express-task-api-v1-EVIDENCE.md`.

## What I built

Built Task API v1 in the existing `task-api/` scaffold (evidence: Task 1-7).

**Created source files**
- `task-api/src/types/task.ts`
- `task-api/src/store/tasks.store.ts`
- `task-api/src/validation/task.validation.ts`
- `task-api/src/handlers/tasks.handlers.ts`
- `task-api/src/routes/tasks.ts`

**Modified**
- `task-api/src/app.ts` (mounted `/api/v1/tasks` router)

**Added tests / Bruno collection** (evidence: Task 8-9)
- `task-api/tests/tasks.test.ts` (covers 5 endpoints + validation/404/malformed JSON/unknown route)
- `task-api/bruno/environments/local.bru`
- Updated `task-api/bruno/health.bru` to use `{{baseUrl}}`
- Task/route Bruno requests:
  - `task-api/bruno/tasks-list.bru`
  - `task-api/bruno/tasks-create.bru`
  - `task-api/bruno/tasks-create-validation-error.bru`
  - `task-api/bruno/tasks-get-by-id.bru`
  - `task-api/bruno/tasks-get-missing.bru`
  - `task-api/bruno/tasks-patch.bru`
  - `task-api/bruno/tasks-patch-validation-error.bru`
  - `task-api/bruno/tasks-delete.bru`
  - `task-api/bruno/tasks-delete-missing.bru`
  - `task-api/bruno/tasks-malformed-json.bru`
  - `task-api/bruno/route-not-found.bru`

**Behavior recorded in evidence**
- In-memory Task API v1 routes/handlers/store wired into the app.
- Hand-written validation (no Zod) used for task request bodies/ids.
- Validation returns `BadRequestError(code="VALIDATION_ERROR", details[])` so the existing central error handler emits the fixed envelope.
- Bruno collection includes assertions for endpoint success cases and fixed error envelope fields.

## Why it's built this way (key decisions)

- **Fixed error envelope via central path:** evidence states validation returns `BadRequestError(code="VALIDATION_ERROR", details[])` so the existing central error handler emits the fixed envelope. This keeps validation failures on the same error contract as other handled errors.
- **Hand-written validation (no Zod):** evidence explicitly records this choice for M05 task request bodies/ids.
- **App wiring kept simple:** `app.ts` was modified to mount the `/api/v1/tasks` router (evidence Task 1-7), reusing the existing scaffold structure.
- **Verification-first evidence:** implementation was followed by typecheck, tests, lint, and format checks with captured command output (Tasks 10-12).

## How to build it (teach it to the next trainee)

1. **Create the M05 task modules** (types, in-memory store, validation, handlers, router) and mount the router in `app.ts` at `/api/v1/tasks` (as recorded in Task 1-7).
2. **Keep validation hand-written for M05.** When validation fails, throw/return through `BadRequestError(code="VALIDATION_ERROR", details[])` so the existing central error handler produces the fixed envelope (Task 1-7 result).
3. **Add endpoint tests before calling it done.** Add Supertest coverage for the 5 task endpoints plus validation/404/malformed JSON/unknown route cases (`task-api/tests/tasks.test.ts`, Task 8-9).
4. **Add a Bruno collection for manual/collection checks.** Include requests for success and error paths, and assert fixed error envelope fields (Task 8-9).
5. **Run quality gates and capture output.**
   - `cd task-api && npm run typecheck` (pass, Task 10)
   - `cd task-api && npm test` (pass after fix, Task 11)
   - `cd task-api && npm run lint` and `npm run format:check` (lint pass; format fixed then pass, Task 12)
6. **Fix failures revealed by evidence and rerun.** The first test run failed because create validation returned only unknown-field details; after collecting unknown-field + field-validation details together, tests were rerun to green (Task 11 note).

## Concepts worth explaining

- **One error envelope contract:** evidence shows validation errors were routed through `BadRequestError(code="VALIDATION_ERROR", details[])` so the central error handler emitted the fixed envelope. This demonstrates a single response shape for handled errors.
- **Validation detail completeness:** the recorded bug/fix shows why validation should aggregate all relevant details (unknown fields + field-validation errors) before returning; otherwise clients get partial feedback and tests fail.

## What tripped me up

- First `npm test` run failed because create validation returned only unknown-field details (Task 11 note).
- Fix: collect unknown-field + field-validation details together, then rerun tests to green (Task 11 note).
- Format check initially reported 3 files with style issues (`src/handlers/tasks.handlers.ts`, `src/validation/task.validation.ts`, `tests/tasks.test.ts`); `prettier --write` fixed them and `format:check` passed (Task 12).

## Checkpoint evidence

### Typecheck (Task 10)
```bash
cd task-api && npm run typecheck
```
```text
> task-api-scaffold@0.1.0 typecheck
> tsc --noEmit
```
(exit code 0)

### Tests (Task 11, after validation fix)
```bash
cd task-api && npm test
```
```text
PASS tests/tasks.test.ts
PASS tests/middleware.test.ts
PASS tests/health.test.ts

Test Suites: 3 passed, 3 total
Tests:       20 passed, 20 total
Snapshots:   0 total
Time:        0.879 s, estimated 4 s
Ran all test suites.
```
(exit code 0)

### Lint / format (Task 12)
```bash
cd task-api && npm run lint
cd task-api && npm run format:check
cd task-api && npx prettier --write src/handlers/tasks.handlers.ts src/validation/task.validation.ts tests/tasks.test.ts
cd task-api && npm run format:check
```
```text
> eslint .   (exit 0)

format:check first run:
[warn] src/handlers/tasks.handlers.ts
[warn] src/validation/task.validation.ts
[warn] tests/tasks.test.ts
[warn] Code style issues found in 3 files.

after prettier --write:
All matched files use Prettier code style!
```

### Not evidenced
- A PR merge is not recorded in `EVIDENCE.md`.
- A Bruno CLI run/pass output is not recorded in `EVIDENCE.md` (Bruno files/assertions were created).

## What I'd do differently

- Aggregate validation details from the start (unknown keys + field-level issues) to avoid the initial test failure recorded in Task 11.
- Run `format:check` (or Prettier write) before the first full test/lint pass to catch style issues earlier (Task 12 showed 3 files needed formatting).
