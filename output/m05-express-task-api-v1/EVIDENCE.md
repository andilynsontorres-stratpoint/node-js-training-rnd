## Task 1-7: Implement M05 Task API v1 (types/store/validation/handlers/routes/app wiring)

### Command
```bash
# Created source files:
# task-api/src/types/task.ts
# task-api/src/store/tasks.store.ts
# task-api/src/validation/task.validation.ts
# task-api/src/handlers/tasks.handlers.ts
# task-api/src/routes/tasks.ts
# Modified:
# task-api/src/app.ts (mounted /api/v1/tasks router)
```

### Result
Source files created and app wired. Hand-written validation (no Zod) used for task request bodies/ids.
Validation returns BadRequestError(code="VALIDATION_ERROR", details[]) so the existing central error
handler emits the fixed envelope.

## Task 8-9: Tests and Bruno collection

### Command
```bash
# Added tests:
# task-api/tests/tasks.test.ts (covers 5 endpoints + validation/404/malformed JSON/unknown route)
# Added Bruno requests:
# task-api/bruno/environments/local.bru
# task-api/bruno/health.bru (updated to use {{baseUrl}})
# task-api/bruno/tasks-list.bru
# task-api/bruno/tasks-create.bru
# task-api/bruno/tasks-create-validation-error.bru
# task-api/bruno/tasks-get-by-id.bru
# task-api/bruno/tasks-get-missing.bru
# task-api/bruno/tasks-patch.bru
# task-api/bruno/tasks-patch-validation-error.bru
# task-api/bruno/tasks-delete.bru
# task-api/bruno/tasks-delete-missing.bru
# task-api/bruno/tasks-malformed-json.bru
# task-api/bruno/route-not-found.bru
```

### Result
Supertest coverage added for success + error paths. Bruno collection includes assertions for endpoint
success cases and fixed error envelope fields.

## Task 10: Typecheck

### Command
```bash
cd task-api && npm run typecheck
```

### Output
```text
> task-api-scaffold@0.1.0 typecheck
> tsc --noEmit
```
(exit code 0)

## Task 11: Test run (after validation fix)

### Command
```bash
cd task-api && npm test
```

### Output (summary)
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

Note: first test run failed because create validation returned only unknown-field details; fixed by
collecting unknown-field + field-validation details together, then reran tests to green.

## Task 12: Lint and format

### Commands
```bash
cd task-api && npm run lint
cd task-api && npm run format:check
cd task-api && npx prettier --write src/handlers/tasks.handlers.ts src/validation/task.validation.ts tests/tasks.test.ts
cd task-api && npm run format:check
```

### Output (summary)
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
