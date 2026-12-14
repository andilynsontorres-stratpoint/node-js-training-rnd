# M08 Self-Paced Learning — Zod Validation & Type Inference (Task API v3)

A self-paced lab for Module 8. You will replace the hand-written request validation that M05
deliberately left in place with a Zod 4 request contract: composed schemas for create, update, list
query and params, a typed `validate({ body, params, query })` middleware that works around Express
5's read-only `req.query`, a single `ZodError` → M05 envelope mapping, Prisma-aligned input mappers,
and fail-fast environment validation.

Everything marked **Reference** comes from this module's `EVIDENCE.md` (T1–T13). Do the work
yourself first; use the reference only to compare outcomes.

## How to use this

- **Time:** ~6 hours (Week 3, Days 4–5 per brief).
- **Prereqs:** M05 Task API v1 (central error envelope) and M07 Prisma layer complete. Read
  `modules/m08-zod-validation/brief.md` and `modules/m08-zod-validation/tasks.md`.
- **Rules:** Zod is pinned to v4 (`zod@4.6.7` in this build's evidence). Zod is the request
  contract; Prisma is the persistence contract. Never pass raw `req.body`/`req.query` to a service
  or to Prisma. Keep one central error handler and one envelope.
- **Evidence rule:** record real command output as you go (runtime, command, exit, output). Do not
  invent numbers.

## Learning objectives

By the end you should be able to:

- Explain why TypeScript types vanish at runtime and why `req.body` must be treated as untrusted.
- Write strict Zod 4 schemas and derive create/update/params/query variants with
  `.extend`, `.partial`, `.pick` instead of writing each one by hand.
- Build a typed `validate({ body, params, query })` middleware that parses every source in one pass
  and aggregates errors.
- Map `ZodError` into the fixed M05 `details` array (`{ path, message }`) in exactly one place.
- Prove with `tsc --noEmit` that handler inputs come from `z.infer`, not from a leftover interface.
- Validate `process.env` once at startup and fail fast.
- Remove the old hand-written validation rather than layering Zod on top of it.

---

## Exercise 1 — Confirm the v2 baseline before changing anything (maps to Setup)

**EVIDENCE:** T1

### Goal
Record the starting point so every later claim has a before/after.

### Steps
1. In `task-api/`, capture runtime, pinned runtime and the Zod version:

```bash
node -v
cat .nvmrc
npm ls zod
```

2. Record the current commit and run the existing gates so you know what "green" looked like
   before your changes:

```bash
git rev-parse HEAD
npm run lint
npm run format:check
npm run build
npm test
```

### Self-check
- [ ] You recorded the actual Node version and the version pinned by `.nvmrc`.
- [ ] `zod@4.x` is installed.
- [ ] The baseline suite is green and you wrote down its size.

**Reference (EVIDENCE T1):**

```text
v26.13.0
24
task-api-scaffold@0.1.0 .../task-api
└── zod@4.6.7
```

Baseline gates: lint / format:check / build exit 0; `Test Suites: 3 passed, 3 total`,
`Tests: 22 passed, 22 total`.

**Done when:** your evidence log has the runtime, pinned runtime, Zod version and baseline test
count.

---

## Exercise 2 — Compose strict request schemas (maps to Build: create/update/list-query/params)

**EVIDENCE:** T2

### Goal
Define the task fields once, then derive every request contract from that one strict object.

### Concepts to review
- `z.object` vs `z.strictObject`: strict rejects unknown keys instead of stripping them.
- `z.infer`, `z.input`, `z.output`; `.extend`, `.partial`, `.pick`, `.omit`.
- Defaults (`default`) vs optional (`optional`) vs nullable (`nullable`) — they are three different
  things.
- `z.coerce.number()` for values that arrive as strings from the URL.

### Steps
1. Write one strict base object with the task fields you accept.
2. Derive the create schema from it. Put `status: "todo"` and `userId: 1` defaults on the create
   schema only.
3. Derive the update schema with `.partial()` and add a refinement that rejects an empty object.
4. Write params and list-query schemas separately, using `z.coerce` for numeric URL values and
   defaults for `page`, `pageSize`, `sort`, `order`.
5. Prove the composition keeps strictness, defaults and trimming:

```bash
npx tsx --eval "
import { createTaskSchema, updateTaskSchema, listTasksQuerySchema } from './src/schemas/task.ts';
const unknown = createTaskSchema.safeParse({ title: 'Ship M08', userId: 1, extra: true });
console.log('create rejects unknown key:', !unknown.success, JSON.stringify(unknown.error?.issues));
console.log('create trims + defaults:', JSON.stringify(createTaskSchema.parse({ title: '  Ship M08  ', userId: 1 })));
console.log('update rejects empty body:', updateTaskSchema.safeParse({}).success === false);
console.log('update accepts partial:', JSON.stringify(updateTaskSchema.parse({ status: 'done' })));
console.log('query coercion + defaults:', JSON.stringify(listTasksQuerySchema.parse({ page: '2', pageSize: '5' })));
"
```

### Self-check
- [ ] Unknown keys are rejected by the create **and** update schemas.
- [ ] `"  Ship M08  "` becomes `"Ship M08"` and create fills the documented defaults.
- [ ] An empty PATCH body is rejected by the refinement.
- [ ] `page: "2"`, `pageSize: "5"` come out as numbers with the documented sort/order defaults.

**Reference (EVIDENCE T2):**

```text
create rejects unknown key: true [{"code":"unrecognized_keys","keys":["extra"],"path":[],"message":"Unrecognized key: \"extra\""}]
create trims + defaults: {"title":"Ship M08","status":"todo","userId":1}
update rejects empty body: true
update accepts partial: {"status":"done"}
query coercion + defaults: {"page":2,"pageSize":5,"sort":"createdAt","order":"desc"}
```

The evidence note is the important part: strictness survives `.extend` and `.partial().refine(...)`
in Zod 4. If you wrote the variants by hand instead, this exercise did not happen.

**Done when:** your evidence shows a rejected unknown key on both create and update, plus the
trim/default/coercion output.

### Stretch
Add a second derived schema with `.pick` (for example an outbound response shape) and confirm that
composition still strips fields you did not pick.

---

## Exercise 3 — Map `ZodError` into the M05 envelope (maps to Build: central mapping)

**EVIDENCE:** T3, T12

### Goal
Turn Zod's issue list into the exact `details` shape M05 fixed, in one place, without changing the
envelope.

### Concepts to review
- `parse` throws; `safeParse` returns `{ success, data }` or `{ success, error }`.
- `z.flattenError`, `z.treeifyError`, `z.prettifyError` — flat vs tree vs human-readable.
- Custom messages via the unified `error` parameter.
- Form-level issues (unknown keys, cross-field refinements) have no field path; decide where they
  go. The evidence uses `(root)`.

### Steps
1. Add one helper in `src/errors.ts` that flattens a `ZodError` into `{ path, message }[]`.
2. Make the existing `toAppError()` call that helper for `ZodError`, keeping the code
   `VALIDATION_ERROR` and the literal message `Request validation failed`.
3. Do not add a second formatter in the middleware.
4. Print the mapped details for a deliberately bad payload:

```bash
npx tsx --eval "
import { createTaskSchema } from './src/schemas/task.ts';
import { toFieldDetails } from './src/errors.ts';
const result = createTaskSchema.safeParse({ title: '', status: 'nope', userId: 0, extra: true });
if (!result.success) console.log(JSON.stringify(toFieldDetails(result.error), null, 2));
"
```

### Self-check
- [ ] Each detail has exactly `path` and `message` — no `code`, no `expected`.
- [ ] Field issues use the field name; unknown-key/form issues use `(root)`.
- [ ] The envelope code and message are unchanged from M05.
- [ ] There is only one Zod formatting implementation in the codebase.

**Reference (EVIDENCE T3):**

```json
[
  { "path": "title", "message": "Title cannot be empty" },
  { "path": "status", "message": "Status must be one of \"todo\", \"in_progress\" or \"done\"" },
  { "path": "userId", "message": "userId must be a positive integer" },
  { "path": "(root)", "message": "Unrecognized key: \"extra\"" }
]
```

**Done when:** your bad payload produces that four-item shape and the envelope still matches M05.

---

## Exercise 4 — Build the typed `validate` middleware (maps to Build: middleware)

**EVIDENCE:** T4

### Goal
Wire a middleware that validates any combination of `body`, `params` and `query`, and hands
handlers typed, parsed values.

### Concepts to review
- In Express 5, `req.query` is a getter. Assigning parsed values back onto it throws; use a side
  channel such as `res.locals` or a typed `req.valid`.
- Parse all present sources before failing, so one 400 can report several problems.
- `z.output<typeof schema>` is the type a handler should receive.

### Steps
1. Give the middleware a `{ body?, params?, query? }` signature.
2. For each supplied source, `safeParse(req[source])`; keep parsed data, collect issues from all
   sources, and only fail after the loop.
3. Store parsed values on a typed side channel and expose one accessor that takes the schema and
   returns its output type. Handlers should use that accessor, never `req.body`/`req.query`
   directly.
4. Augment the Express `Request` type for the bag if you use `req.valid`.
5. Update the middleware tests for the new signature and run them:

```bash
npm test -- tests/middleware.test.ts
```

### Self-check
- [ ] Passing `{ body, params }` reports problems from both in one response.
- [ ] Query numbers arrive as numbers in the handler.
- [ ] Nothing assigns to `req.query`.
- [ ] The handler's input type is tied to the schema it names (rename a schema field and
      `tsc --noEmit` should fail in the handler).
- [ ] The middleware test suite passes.

**Reference (EVIDENCE T4):** `tests/middleware.test.ts` → `1 passed`, `5 passed` tests;
`tests/validation.test.ts` → `1 passed`, `7 passed` tests. Parsed values live on `req.valid`
because `req.query` is read-only in Express 5; the accessor returns `z.output<typeof schema>`.

**Done when:** your middleware validates multiple sources per request and handlers read only the
parsed bag.

---

## Exercise 5 — Rewire routes and handlers, then prove types with `tsc` (maps to Build: wiring + verification)

**EVIDENCE:** T5/T6

### Goal
Put exactly one `validate(...)` call on each route and make the compiler prove the handler inputs
come from the schemas.

### Steps
1. Mount `validate({ ... })` on every task route for the sources that route reads; validate params
   and body together on PATCH.
2. Replace hand-read values in handlers with the typed accessor.
3. Map Zod input to Prisma input in the service (`satisfies Prisma.TaskUncheckedCreateInput` /
   `Prisma.TaskUpdateInput` in the evidence) instead of passing a request object through.
4. Add compile-time assertions that the inferred input types are the schema outputs and that every
   create field exists on the Prisma input type.
5. Run the type gate:

```bash
npm run build
```

### Self-check
- [ ] Every route that reads a source validates that source.
- [ ] No handler reads `req.body`, `req.params` or `req.query` directly.
- [ ] Renaming a schema field fails `tsc --noEmit` in the compile-time assertion and the Prisma
      input mappers — try it, then revert. (The handler only forwards the inferred type, so the
      error surfaces one layer down, not in the handler itself.)
- [ ] `tsc --noEmit` exits 0.

**Reference (EVIDENCE T5/T6):**

```text
> task-api-scaffold@0.1.0 build
> tsc --noEmit
```

The evidence note records `Expect<Equal<...>>` assertions for the create/update output types and
for create keys against `Prisma.TaskUncheckedCreateInput`, plus `satisfies` mappers in the service.

**Done when:** `tsc --noEmit` passes and you have deliberately seen it fail after a schema rename.

---

## Exercise 6 — Fail fast on bad environment (maps to Build: env validation)

**EVIDENCE:** T7

### Goal
Validate `process.env` once at startup, with a message a human can act on, before the server or
database reads a half-valid config.

### Steps
1. Add an env schema and parse it once in `config.ts`.
2. On failure, print the formatted issues to stderr and exit non-zero. The evidence shows the
   prettified form: a header line, then `✖ <message>` and `→ at <field>`.
3. Prove it with a bad value:

```bash
PORT=not-a-number npx tsx --eval "import('./src/config.ts')"
```

### Self-check
- [ ] The process exits 1, it does not start a server.
- [ ] The message names the offending variable.
- [ ] A valid environment still boots.

**Reference (EVIDENCE T7), stderr and exit 1:**

```text
Invalid environment configuration:
✖ PORT must be a number
  → at PORT
```

**Done when:** your bad-value command exits 1 with a readable, field-specific message.

---

## Exercise 7 — Delete the old validation and prove it is gone (maps to Build: removal)

**EVIDENCE:** T8

### Goal
Remove the M05 hand-written checks entirely. Zod must replace them, not sit beside them.

### Steps
1. Delete the old validation module(s) and any now-empty directory.
2. Grep for the patterns hand-written validation leaves behind:

```bash
grep -rn "if (!body\.\|if (!req\.body\|typeof .*=== \"string\"\|Number.isInteger\|Array.isArray" src/ | grep -v generated
grep -rn "req\.body" src/
```

3. Read every remaining hit and confirm it is not request validation.

### Self-check
- [ ] The old validation file/directory no longer exists.
- [ ] The only grep hits are unrelated (logger fallback, error-code narrowing, comments).
- [ ] No service or Prisma call receives a raw request object.
- [ ] All routes still behave after deletion (tests, next exercise).

**Reference (EVIDENCE T8):** `ls src/validation` → `No such file or directory`; the pattern grep
left only `src/middleware/http-logger.ts:16` and `src/errors.ts:60`; the `req.body` grep matched
only a comment in `src/types/express.d.ts`.

**Done when:** the greps are clean and you can justify each survivor in one sentence.

---

## Exercise 8 — Prove rejection before business logic (maps to Verify)

**EVIDENCE:** T9, T12, T13

### Goal
Show that invalid input gets a 400 with field details and never reaches a service or Prisma.

### Steps
1. Add contract tests for: unknown body keys, unknown PATCH keys, query coercion and defaults,
   out-of-range `pageSize`, empty `q`, and params+body failing together.
2. Assert every detail has exactly `path` and `message`.
3. Fire live probes against the app:

```bash
LOG_LEVEL=fatal NODE_ENV=test DATABASE_URL=file:./test.db npx tsx --eval "
import request from 'supertest';
import { createApp } from './src/app.ts';
(async () => {
  const app = createApp();
  const create = await request(app).post('/api/v1/tasks').send({ title: '', status: 'nope', userId: 0, extra: true });
  console.log('POST /api/v1/tasks ->', create.status);
  console.log(JSON.stringify(create.body, null, 2));
  process.exit(0);
})();
"
```

4. Also probe a bad enum in the query string, a JSON array body, and `{ dueDate: null }` on PATCH.

### Self-check
- [ ] Invalid input returns 400 `VALIDATION_ERROR` with `details` in the M05 shape.
- [ ] A PATCH with a bad `:id` and an empty body reports **both** problems.
- [ ] None of the rejection paths created or updated a row.
- [ ] The full suite is green.

**Reference (EVIDENCE T12):**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "50e21474-137d-47e4-bbb4-e47af98f5441",
    "details": [
      { "path": "title", "message": "Title cannot be empty" },
      { "path": "status", "message": "Status must be one of \"todo\", \"in_progress\" or \"done\"" },
      { "path": "userId", "message": "userId must be a positive integer" },
      { "path": "(root)", "message": "Unrecognized key: \"extra\"" }
    ]
  }
}
```

`GET /api/v1/tasks?pageSize=101` → 400 with `{ "path": "pageSize", "message": "pageSize must be at
most 100" }`.

**Reference (EVIDENCE T13):**

```text
bad status -> 400 { path: 'status', message: 'Status must be one of "todo", "in_progress" or "done"' }
array body -> 400 VALIDATION_ERROR
clear dueDate -> 400 [ { path: 'dueDate', message: 'dueDate must be an ISO 8601 date-time' } ]
```

Note the third line: `optional()` means "absent", not "clear it". A `null` is a 400 unless you
explicitly make the field `.nullable()`.

**Done when:** your evidence has a real 400 body with field-level details and a multi-source PATCH
failure.

### Stretch
Decide the PATCH-clearing contract for `dueDate`/`priority` and implement it deliberately:
`.nullable().optional()` in the schema, and a service branch that distinguishes `null` from
`undefined`.

---

## Exercise 9 — Update the HTTP collection (maps to Verify)

**EVIDENCE:** T10

### Goal
Keep the manual API collection honest about the new contract.

### Steps
1. Update the existing validation-error requests to assert `details[0].path` and
   `details[0].message`.
2. Add a request for an invalid list query (`pageSize=101`) and one for an unknown body field.
3. If the CLI is available, run the collection against a local server; if not, record that it was
   not executed and rely on the Supertest coverage.

### Self-check
- [ ] Collection files assert field-level details, not just `details isArray`.
- [ ] You recorded whether the collection actually ran.

**Reference (EVIDENCE T10):** twelve task requests present, including
`tasks-create-unknown-field.bru` and `tasks-list-invalid-query.bru`. The evidence note is explicit:
Bruno CLI was not installed, so the collection was **not executed** in that run; the contract was
proven by Supertest instead.

**Done when:** your collection matches the contract and your evidence says whether it ran.

---

## Exercise 10 — Run every gate and report the audit honestly (maps to Verify/Definition of done)

**EVIDENCE:** T11

### Steps
1. Run the gates from `task-api/`:

```bash
npm run lint
npm run format:check
npm run build
npm test
npm audit
```

2. Record exit code and output for each. If `npm audit` is not clean, identify whether the
   advisories are direct or transitive, and whether any fix is breaking.

### Self-check
- [ ] lint, format:check, build all exit 0.
- [ ] The test count grew from the baseline and every test passes.
- [ ] You did not claim a clean audit if it is not clean.
- [ ] You did not change the lockfile to hide an advisory.

**Reference (EVIDENCE T11):** lint / format:check / build exit 0;
`Test Suites: 4 passed, 4 total`, `Tests: 29 passed, 29 total` (22 at baseline);
`npm audit` exit 1 with `19 vulnerabilities (18 moderate, 1 critical)` — the critical one is a
transitive `cross-spawn` advisory under Jest's dev toolchain, and fixing it requires a breaking
toolchain bump, which is out of scope for this module.

**Done when:** your evidence has all five commands with exit codes and an honest audit note.

---

## Submission checklist

- [ ] Zod 4 schemas exist for create, update, list query and params, and the create/update variants
      are derived (`.extend` / `.partial`), not retyped (EVIDENCE T2).
- [ ] Typed `validate({ body, params, query })` parses every source in one pass; parsed values live
      on a typed side channel because `req.query` is read-only in Express 5 (T4).
- [ ] `ZodError` maps to `{ path, message }[]` in one place; form-level issues use `(root)`; the M05
      code and literal message are unchanged (T3, T12).
- [ ] `tsc --noEmit` passes and proves handler inputs come from `z.infer` (T5/T6).
- [ ] No manual `if (!body.title)`-style checks remain; the old validation module is deleted (T8).
- [ ] Invalid input never reaches Prisma — every route validates each source it reads, and live
      probes confirm 400s with no writes (T12, T13).
- [ ] Env validation fails fast with a readable, field-specific message (T7).
- [ ] All quality gates recorded with exit codes; audit caveat stated plainly (T11).
- [ ] v3 merged by pull request (see the honest gap below).

## Notes from evidence (honest gaps)

- **No PR exists yet.** EVIDENCE records the v2 baseline commit
  `5b7f0211c09a91713f0e23e3a2d6699b0a305605` and no M08 commit, branch or pull request, because the
  workflow requires an explicit `/commit`. The "merged by PR" checkbox is open in the write-up too.
- **Bruno was not executed.** The collection was updated but the CLI is not installed in the
  captured environment (EVIDENCE T10); the contract is covered by Supertest (T4, T9).
- **Runtime drift.** Evidence was captured on Node `v26.13.0` while `task-api/.nvmrc` pins `24`
  (T1). Re-run the gates under the pinned version before you submit.
- **`npm audit` is not clean** (19 advisories, 1 critical, all in the dev toolchain). This predates
  the module and the lockfile was not modified (T11). Do not paper over it.
- **PATCH cannot clear nullable fields.** `{ dueDate: null }` is a 400 because the schema uses
  `optional()`, not `nullable().optional()` (T13). That is a contract decision to make explicitly,
  not a bug to hide.
- **`z.flattenError` flattens nested paths.** It is correct for today's flat request bodies; a
  nested schema would need an issue walker instead.
