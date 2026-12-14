# M08 Self-Paced Work — Validation

Stage 6 of the Build-to-Teach cycle. I copied the M08 build (`task-api/`, v3) into
`output/m08-zod-validation/self-paced-work/` and ran every runnable command from
`self-paced-learning.md` there. The folder has its own `.env` / `.env.test`, and `node_modules` is a
symlink to `../../../task-api/node_modules` (same workaround as M07: no reinstall in this
environment). The module-level `.gitignore` keeps this verification copy out of git.

**Setup performed before the exercises** (not itself an exercise command):

```text
$ npm run db:generate
Loaded Prisma config from prisma7.config.ts.

Prisma schema loaded from prisma/schema.prisma.

✔ Generated Prisma Client (7.10.1) to ./src/generated/prisma in 26ms
(exit 0)

$ npx prisma@7 migrate deploy --config prisma7.config.ts
migrations/
  └─ 20261125000000_init/
    └─ migration.sql
  └─ 20261212092025_add_completed_at/
    └─ migration.sql
  └─ 20261212092104_hand_edit_completed_at_index/
    └─ migration.sql

All migrations have been successfully applied.
(exit 0)
```

**Environment**

```text
$ node -v
v26.13.0

$ cat .nvmrc
24
```

Note: the repo pins Node `24`; this run used the available `v26.13.0`, same as M07's validation.
`zod@4.6.7` came from the symlinked `node_modules`.

---

## Exercise 1 — Confirm the v2 baseline

```text
$ node -v
v26.13.0

$ cat .nvmrc
24

$ npm ls zod
task-api-scaffold@0.1.0 .../output/m08-zod-validation/self-paced-work
└── zod@4.6.7

$ git rev-parse HEAD
5b7f0211c09a91713f0e23e3a2d6699b0a305605
```

**PASS (with a scope note).** The runtime/pin/Zod check is reproducible. The baseline-gate half of
the exercise cannot be reproduced in this folder: `self-paced-work/` is a copy of the **completed
v3 build**, so `npm test` here reports `4 suites / 29 tests`, not the pre-M08 `3 suites / 22 tests`.
The true v2 baseline is captured in `EVIDENCE.md` T1 (`Tests: 22 passed, 22 total`). Gate exits in
this folder are recorded under Exercise 10.

---

## Exercise 2 — Compose strict request schemas

```text
$ npx tsx --eval "...createTaskSchema / updateTaskSchema / listTasksQuerySchema checks..."
create rejects unknown key: true [{"code":"unrecognized_keys","keys":["extra"],"path":[],"message":"Unrecognized key: \"extra\""}]
create trims + defaults: {"title":"Ship M08","status":"todo","userId":1}
update rejects empty body: true
update accepts partial: {"status":"done"}
query coercion + defaults: {"page":2,"pageSize":5,"sort":"createdAt","order":"desc"}
(exit 0)
```

**PASS.** Unknown keys are rejected after `.extend` and `.partial().refine(...)`; trimming,
create defaults and query coercion/defaults all match the material's expected output.

---

## Exercise 3 — Map `ZodError` into the M05 envelope

```text
$ npx tsx --eval "...createTaskSchema.safeParse(bad payload) -> toFieldDetails..."
[
  {
    "path": "title",
    "message": "Title cannot be empty"
  },
  {
    "path": "status",
    "message": "Status must be one of \"todo\", \"in_progress\" or \"done\""
  },
  {
    "path": "userId",
    "message": "userId must be a positive integer"
  },
  {
    "path": "(root)",
    "message": "Unrecognized key: \"extra\""
  }
]
(exit 0)
```

**PASS.** Four details, each with exactly `path` and `message`; form-level unknown key maps to
`(root)`.

---

## Exercise 4 — Typed `validate` middleware

```text
$ npm test -- tests/middleware.test.ts
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total

$ npm test -- tests/validation.test.ts
Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
```

**PASS.** Both suites pass in the copied folder, so the material's expected counts (5 and 7) are
reproducible.

---

## Exercise 5 — Rewire routes/handlers and prove types with `tsc`

```text
$ npm run build
> task-api-scaffold@0.1.0 build
> tsc --noEmit
(exit 0)
```

I also executed the self-check's "rename a schema field, confirm `tsc` fails, revert" step. The
probe renamed `taskBaseSchema.title` to `titleRenamed` and ran the build:

```text
src/schemas/task.ts(142,3): error TS2344: Type 'false' does not satisfy the constraint 'true'.
src/services/tasks.service.ts(31,18): error TS2339: Property 'title' does not exist on type '{ titleRenamed: string; ... }'.
src/services/tasks.service.ts(48,15): error TS2339: Property 'title' does not exist on type '{ titleRenamed?: string; ... }'.
src/services/tasks.service.ts(48,52): error TS2339: Property 'title' does not exist on type '{ titleRenamed?: string; ... }'.
(build exit 1)
```

After restoring the file, `npm run build` exited 0 again.

**PASS, with a material correction.** The compiler guard fires in two places: the compile-time
assertion in `src/schemas/task.ts` and the Prisma input mappers in `tasks.service.ts`. It does
**not** fail inside the HTTP handler, because the handler only forwards the inferred type to the
service. The original self-check said "breaks `tsc --noEmit` at the handler"; I corrected that line
in `self-paced-learning.md` to name the layer that actually fails. The lesson — schema drift cannot
reach Prisma unnoticed — still holds.

---

## Exercise 6 — Fail fast on bad environment

```text
$ PORT=not-a-number npx tsx --eval "import('./src/config.ts')"
Invalid environment configuration:
✖ PORT must be a number
  → at PORT
(exit 1)
```

**PASS.** Process exits 1 with a readable, field-specific message. (The "valid environment still
boots" self-check was not exercised; booting a server is outside this validation run.)

---

## Exercise 7 — Delete the old validation and prove it is gone

```text
$ ls src/validation
ls: src/validation: No such file or directory
(exit 1)

$ grep -rn "if (!body\.\|if (!req\.body\|typeof .*=== \"string\"\|Number.isInteger\|Array.isArray" src/ | grep -v generated
src/middleware/http-logger.ts:16:    return typeof id === "string" ? id : randomUUID();
src/errors.ts:60:  return typeof code === "string" ? code : undefined;
(exit 0)

$ grep -rn "req\.body" src/
src/types/express.d.ts:3:// validated() in src/middleware/validate.ts, never through req.body directly.
(exit 0)
```

**PASS.** No `src/validation/` directory. The only pattern hits are a logger fallback and Prisma
error-code narrowing; the only `req.body` hit is a comment. Both survivors are non-validation, as
the material predicts.

---

## Exercise 8 — Prove rejection before business logic

Material command:

```text
$ LOG_LEVEL=fatal NODE_ENV=test DATABASE_URL=file:./test.db npx tsx --eval "...POST bad payload..."
POST /api/v1/tasks -> 400
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "935f5026-769d-4b8e-ac32-eed18ce49dbe",
    "details": [
      { "path": "title", "message": "Title cannot be empty" },
      { "path": "status", "message": "Status must be one of \"todo\", \"in_progress\" or \"done\"" },
      { "path": "userId", "message": "userId must be a positive integer" },
      { "path": "(root)", "message": "Unrecognized key: \"extra\"" }
    ]
  }
}
(exit 0)
```

Step-4 probes:

```text
$ LOG_LEVEL=fatal NODE_ENV=test DATABASE_URL=file:./test.db npx tsx --eval "...bad status / array body / dueDate null / bad id + empty body..."
bad status -> 400 {
  path: 'status',
  message: 'Status must be one of "todo", "in_progress" or "done"'
}
array body -> 400 VALIDATION_ERROR
clear dueDate -> 400 [
  { path: 'dueDate', message: 'dueDate must be an ISO 8601 date-time' }
]
bad id + empty body -> 400 [{"path":"id","message":"id must be a number"},{"path":"(root)","message":"At least one field must be provided"}]
(exit 0)
```

Full suite:

```text
$ npm test
Test Suites: 4 passed, 4 total
Tests:       29 passed, 29 total
(exit 0)
```

**PASS.** The envelope shape matches M05 exactly (`VALIDATION_ERROR`, `Request validation failed`,
`details` of `{ path, message }`). Multi-source PATCH reports `id` **and** `(root)` in one 400. All
probes are rejection paths, so no service or Prisma write was reached.

---

## Exercise 9 — Update the HTTP collection

```text
$ ls bruno/tasks-*.bru
bruno/tasks-create-unknown-field.bru
bruno/tasks-create-validation-error.bru
bruno/tasks-create.bru
bruno/tasks-delete-missing.bru
bruno/tasks-delete.bru
bruno/tasks-get-by-id.bru
bruno/tasks-get-missing.bru
bruno/tasks-list-invalid-query.bru
bruno/tasks-list.bru
bruno/tasks-malformed-json.bru
bruno/tasks-patch-validation-error.bru
bruno/tasks-patch.bru
(exit 0)

$ command -v bruno || command -v bru
(exit 1 — no Bruno CLI on PATH)
```

**PARTIAL / N/A for execution.** All twelve request files are present, including the two added by
M08. The collection could not be executed because the Bruno CLI is not installed, exactly as
recorded in `EVIDENCE.md` T10. Supertest covers the same contract (Exercises 4 and 8). The material
already instructs the learner to record this honestly; no change needed.

---

## Exercise 10 — Run every gate and report the audit honestly

```text
$ npm run lint
> task-api-scaffold@0.1.0 lint
> eslint .
(exit 0)

$ npm run format:check
> task-api-scaffold@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
(exit 0)

$ npm run build
> task-api-scaffold@0.1.0 build
> tsc --noEmit
(exit 0)

$ npm test
Test Suites: 4 passed, 4 total
Tests:       29 passed, 29 total
(exit 0)

$ npm audit
19 vulnerabilities (18 moderate, 1 critical)

To address issues that do not require attention, run:
  npm audit fix

To address all issues (including breaking changes), run:
  npm audit fix --force
(exit 1)
```

**PASS for the four gates; audit is honestly red.** `npm audit` exits 1 with the pre-existing
dev-toolchain advisories (critical is transitive `cross-spawn` under Jest). The material's
instruction is to report this rather than hide it, and the run matches `EVIDENCE.md` T11 exactly.
No dependency or lockfile change was made.

---

## Commands not run (and why)

- **`npm install`** — no registry access assumed; `node_modules` is symlinked to `task-api/`.
  `npm run db:generate` was run instead to produce the Prisma client locally.
- **`npm run db:seed`** — not part of any M08 exercise. Migrations were applied with `migrate
  deploy`; the test suite creates the user row it needs.
- **`migrate reset`** — not part of the M08 material, so no destructive command was needed or run.
- **Booting the server** (`npm run dev` / `npm start`) — Exercise 6's "valid environment still
  boots" is a self-check, not a command; starting a long-running server was out of scope here.
- **Bruno CLI run** — CLI absent (Exercise 9).

## Material changes made during validation

- `self-paced-learning.md`, Exercise 5 self-check: changed "Renaming a schema field breaks
  `tsc --noEmit` at the handler" to say the failure appears in the compile-time assertion and the
  Prisma input mappers (the handler only forwards the inferred type). The rename probe above is the
  evidence.

## Gaps / notes

- Validation ran on Node `v26.13.0` while the repo pins `24`; all commands passed. Same caveat as
  M07.
- `self-paced-work/` is git-ignored by `output/m08-zod-validation/.gitignore`, so this folder is a
  local verification copy, not a second committed solution. The verified build remains `task-api/`.
- The copy includes the M08 build as-is; it does not reproduce the pre-M08 baseline (see Exercise 1).
- `npm audit` cannot go green without a breaking Jest toolchain bump, which is out of scope for this
  module (see `knowledge/retros/m08-validate.md`).

## Result

**PASS** — every runnable material command was executed in `self-paced-work/` with the expected
result: strict schema composition, ZodError → envelope mapping, middleware suites (5 + 7), `tsc
--noEmit` plus a deliberate drift probe, env fail-fast (exit 1), removal greps, live 400 payloads
including multi-source PATCH, and the full suite (4 suites / 29 tests). Two items are environment
limitations, both pre-existing and already documented in the module evidence: Bruno CLI is absent,
and `npm audit` reports 19 dev-toolchain advisories (1 critical, transitive `cross-spawn`).
