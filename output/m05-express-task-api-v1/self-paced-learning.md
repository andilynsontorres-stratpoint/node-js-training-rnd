# M05 Self-Paced Learning — Express: Routing, Middleware & Error Handling (Task API v1)

A self-paced lab for Module 5. The point is to build a small but real REST API the hard-but-clear
way: wire an Express 5 app with explicit middleware order, hand-write validation, and make every
failure flow through one central error handler that returns a fixed envelope.

Everything marked **Reference** comes from this module's `EVIDENCE.md`, so you can compare your own
work. Do the exercises yourself first — this material deliberately contains no solutions file.

## How to use this

- **Time:** ~12 hours (Week 2, Days 3-5 per the brief). The Friday gate is a PR.
- **Prereqs:** M04 complete and the Day 0 `task-api/` scaffold available. Read
  `modules/m05-express-task-api-v1/brief.md` and `tasks.md` first, especially the fixed Task API
  contract (error envelope + Task fields/scope).
- **Rules:** TypeScript 7 (strict), ESM with real `.ts` import specifiers, Node 24 LTS. Express 5
  only as already pinned in the scaffold. No DB/Prisma queries, no external services, no new deps,
  no Zod for M05 request validation. Keep `app.ts` (export app, no `listen`) separate from
  `server.ts`.
- **Workflow:** work in your own branch/folder flow, use the existing `task-api/` scaffold, prove
  behavior with Supertest and command output (not visual inspection), and capture real command output
  as evidence.
- **When stuck:** reproduce with one failing test/request, inspect the central error path, change one
  thing, rerun the narrowest command. Hints are in the steps; answers are not.

## Learning objectives

By the end you should be able to:

- Build `/api/v1/tasks` in-memory CRUD routes with Express 5 routing/handlers separated cleanly.
- Explain and preserve middleware order (`requestId`/logging/security/parsing/routes/404/error handler).
- Hand-write request validation and return validation failures as
  `BadRequestError(code="VALIDATION_ERROR", details[])`.
- Keep every error response on the fixed envelope produced by the central error handler.
- Verify the API with Supertest, a Bruno collection, and the project quality gates.

---

## Exercise 1 — Map the scaffold and wire the task router

**Maps to:** `EVIDENCE.md` Task 1-7 (source files created, app wired).

### Goal

Add the M05 Task API modules to the existing scaffold and mount the router without breaking the
app/server separation or existing middleware stack.

### Concepts to review

- `createApp()` builds/exports the app; `server.ts` is the only place that listens.
- Router modules vs handlers vs store/validation/types responsibilities.
- Middleware order and why 404/error handlers come last.
- M05 scope: in-memory only, Task resource only (`id`, `title`, `description?`, `status`).

### Steps

1. Read the existing scaffold files (`src/app.ts`, `src/errors.ts`, error middleware, routes,
   tests) so you extend the current pattern instead of inventing a parallel one.
2. Create the Task API modules:
   - `task-api/src/types/task.ts`
   - `task-api/src/store/tasks.store.ts`
   - `task-api/src/validation/task.validation.ts`
   - `task-api/src/handlers/tasks.handlers.ts`
   - `task-api/src/routes/tasks.ts`
3. Mount `/api/v1/tasks` in `task-api/src/app.ts`. Keep the app export-only (no `listen()`).
4. Confirm the route surface matches the M05 contract: list/create/get-by-id/patch/delete for tasks,
   plus existing health/404 behavior.

**Reference (EVIDENCE Task 1-7):** source files were created and app wiring was updated by mounting
the `/api/v1/tasks` router in `task-api/src/app.ts`.

### Self-check

- [ ] `src/app.ts` exports the app and does not call `listen()`.
- [ ] `/api/v1/tasks` is mounted in the app.
- [ ] Task logic is split into types/store/validation/handlers/routes (not all in one file).
- [ ] No DB/Prisma calls and no new dependencies were added.

**Done when:** the app compiles with the new router mounted and the existing health route still works.

### Stretch

Trace one request end-to-end (request-id -> logger -> route -> handler -> response) and write down
which middleware would break behavior if moved after the router.

---

## Exercise 2 — Hand-write validation and keep the fixed error envelope

**Maps to:** `EVIDENCE.md` Task 1-7, Task 11 (validation bug + fix).

### Goal

Validate task request bodies/ids by hand (no Zod) and route failures through the central error
contract.

### Concepts to review

- M05 fixed error envelope: `{ error: { code, message, details?, requestId } }`.
- `details` is for validation errors.
- Operational validation failures vs programmer errors.
- Why M05 asks for hand-written validation before M08 introduces Zod.

### Steps

1. Implement hand-written validation for create/patch task bodies and task id params.
2. On validation failure, throw `BadRequestError(code="VALIDATION_ERROR", details[])` (or the
   equivalent project pattern) so the existing central error handler emits the fixed envelope.
3. Include useful field-level details (path/message). Do not leak stack traces.
4. Add/adjust a test case that would catch partial validation details (for example unknown field plus
   invalid field values).

**Reference (EVIDENCE Task 1-7):** "Hand-written validation (no Zod) used for task request bodies/ids.
Validation returns BadRequestError(code="VALIDATION_ERROR", details[]) so the existing central error
handler emits the fixed envelope."

**Reference (EVIDENCE Task 11):** first `npm test` run failed because create validation returned only
unknown-field details; fix was to collect unknown-field + field-validation details together, then
rerun tests to green.

### Self-check

- [ ] No Zod is used in the M05 task request path.
- [ ] Validation failures return `VALIDATION_ERROR` with `details[]` and `requestId`.
- [ ] Unknown fields and invalid field values can be reported together (not one-at-a-time drop-off).
- [ ] Responses do not include stack traces.

**Done when:** invalid create/patch/id inputs hit the same fixed envelope shape as other API errors.

### Stretch

Manually test malformed JSON and confirm it returns the expected error envelope path used by the
existing scaffold.

---

## Exercise 3 — Implement the 5 in-memory task endpoints

**Maps to:** `EVIDENCE.md` Task 1-7, Task 8-9.

### Goal

Make the Task API v1 endpoints work end-to-end using an in-memory store.

### Concepts to review

- REST status codes for list/create/get/patch/delete and not-found cases.
- Route params (`:id`) and JSON request bodies.
- Separation of concerns: router -> handler -> validation/store.
- Keeping response behavior consistent (especially 404 and validation paths).

### Steps

1. Implement an in-memory store for tasks (create/list/get/update/delete).
2. Implement handlers for the five endpoints (names evidenced by Bruno/tests): list, create, get by
   id, patch, delete.
3. Return appropriate success responses and route missing resources to the not-found error path.
4. Keep the store in memory only; do not add persistence or Prisma queries.

**Reference (EVIDENCE Task 8-9):** Supertest coverage was added for "5 endpoints + validation/404/
malformed JSON/unknown route". Bruno requests were added for list/create/create-validation-error/
get-by-id/get-missing/patch/patch-validation-error/delete/delete-missing/malformed-json/route-not-found.

### Self-check

- [ ] All five task endpoints exist under `/api/v1/tasks`.
- [ ] Missing task ids return the not-found error path.
- [ ] Unknown routes return the not-found/error-envelope path.
- [ ] Data is in-memory only and resets with process/test setup as appropriate.

**Done when:** you can exercise every success and failure case through Supertest or Bruno.

### Stretch

Add one extra negative case mentally (or as a local experiment): empty PATCH body. Compare your
result to the fixed envelope contract.

---

## Exercise 4 — Prove behavior with Supertest and Bruno

**Maps to:** `EVIDENCE.md` Task 8-9.

### Goal

Lock the API behavior with automated tests and a Bruno collection that asserts the fixed envelope.

### Concepts to review

- Supertest against the exported app (no listening server required).
- Assertions for status + body shape + envelope fields.
- Bruno collection structure (`environments/`, request `.bru` files, assertions).

### Steps

1. Add `task-api/tests/tasks.test.ts` covering the 5 endpoints plus validation/404/malformed JSON/
   unknown route.
2. Add/update Bruno requests:
   - `task-api/bruno/environments/local.bru`
   - `task-api/bruno/health.bru` (use `{{baseUrl}}`)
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
3. Assert success cases and fixed error envelope fields in Bruno.

**Reference (EVIDENCE Task 8-9):** "Supertest coverage added for success + error paths. Bruno
collection includes assertions for endpoint success cases and fixed error envelope fields."

### Self-check

- [ ] `tests/tasks.test.ts` exists and covers success + error paths.
- [ ] Bruno collection contains the listed request files and local environment.
- [ ] `health.bru` uses `{{baseUrl}}`.
- [ ] Error-path assertions check envelope fields (not just status code).

**Done when:** a reviewer can see both automated (Supertest) and manual/collection (Bruno) evidence.

### Stretch

Run the Bruno collection with Bruno CLI if available in your environment and capture the output as
extra evidence (not recorded in the original EVIDENCE.md).

---

## Exercise 5 — Run quality gates and capture evidence

**Maps to:** `EVIDENCE.md` Task 10-12.

### Goal

Use the real project gates to confirm the M05 build is clean, and debug from actual command output.

### Concepts to review

- `tsc --noEmit` as the type gate.
- Jest/Supertest run in this project (`npm test`).
- Lint + Prettier checks and formatting fixes.

### Steps

1. Run typecheck:
   ```bash
   cd task-api && npm run typecheck
   ```
2. Run tests:
   ```bash
   cd task-api && npm test
   ```
   If a test fails, fix the root cause and rerun. Capture the failing symptom and the passing rerun.
3. Run lint/format checks:
   ```bash
   cd task-api && npm run lint
   cd task-api && npm run format:check
   ```
   If formatting fails, run Prettier on the reported files, then rerun `format:check`.
4. Save command output in an evidence file as you go.

**Reference (EVIDENCE Task 10):** `npm run typecheck` passed (`tsc --noEmit`, exit code 0).

**Reference (EVIDENCE Task 11):** after the validation-details fix, tests passed:
`PASS tests/tasks.test.ts`, `PASS tests/middleware.test.ts`, `PASS tests/health.test.ts`;
`Test Suites: 3 passed, 3 total`; `Tests: 20 passed, 20 total` (exit code 0).

**Reference (EVIDENCE Task 12):** `npm run lint` passed; first `format:check` reported 3 files
(`src/handlers/tasks.handlers.ts`, `src/validation/task.validation.ts`, `tests/tasks.test.ts`);
after `prettier --write`, `All matched files use Prettier code style!`

### Self-check

- [ ] `npm run typecheck` exits 0.
- [ ] `npm test` passes (all suites green).
- [ ] `npm run lint` exits 0.
- [ ] `npm run format:check` passes.
- [ ] You captured real command output (including at least one fix/rerun if one happened).

**Done when:** the same quality gates recorded in EVIDENCE.md pass in your workspace.

### Stretch

Run the same commands in a clean copy/workspace (like `self-paced-work/`) and write a short
`VALIDATION.md` summarizing pass/fail and what was not run.

---

## Evidence checkpoints (from `EVIDENCE.md`)

Use these as comparison points, not as copy-paste answers:

- Task 1-7: task types/store/validation/handlers/routes created; `app.ts` mounted `/api/v1/tasks`; hand-written validation returned `BadRequestError(code="VALIDATION_ERROR", details[])`.
- Task 8-9: `tests/tasks.test.ts` added; Bruno local env + 12 request files updated/added (health + task success/error paths + unknown route).
- Task 10: `tsc --noEmit` passed.
- Task 11: first test run failed (unknown-field-only details), fix applied (collect unknown + field validation details), rerun passed (`3` suites, `20` tests).
- Task 12: lint passed; Prettier fixed 3 files; format check passed.

## Notes / limits

- This guide is grounded in `EVIDENCE.md` only. It does not claim a PR merge or a Bruno CLI run.
- The original evidence records the real fix discovered during validation (aggregation of validation details). If you hit a different bug, capture it with the same discipline.
