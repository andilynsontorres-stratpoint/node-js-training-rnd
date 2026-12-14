# M08 Write-Up — Zod Validation & Type Inference (Task API v3)

> Filled from `output/m08-zod-validation/EVIDENCE.md` (T1–T13), captured during `/apply` and
> `/validate`. No number or claim below goes beyond that evidence. Build lives in `task-api/`; this
> folder holds artifacts only.

## What I built

Task API v3 — a strict Zod 4 request contract for the existing Prisma-backed task API, plus the
typed middleware that enforces it before any handler or service runs.

Evidence-backed pieces:

- **Composed request schemas** in `task-api/src/schemas/task.ts`: one strict task field set, with
  create derived via `.extend`, update via `.partial().refine(...)`, and params/list-query as their
  own objects. Create applies `status: "todo"` / `userId: 1` defaults; query applies
  `page=1`, `pageSize=20`, `sort=createdAt`, `order=desc` and coerces numeric strings (T2).
- **Typed `validate({ body, params, query })`** in `task-api/src/middleware/validate.ts`: parses
  every supplied source in one pass, aggregates issues, and puts parsed values on `req.valid`.
  Handlers read them through `validated(req, source, schema)`, which returns `z.output<typeof schema>`
  (T4).
- **One Zod → envelope mapping** in `task-api/src/errors.ts`: `toFieldDetails()` flattens a
  `ZodError` into `{ path, message }[]`, and `toAppError()` reuses it (T3).
- **Prisma alignment** in `task-api/src/services/tasks.service.ts`: the service's input mappers
  return `satisfies Prisma.TaskUncheckedCreateInput` / `Prisma.TaskUpdateInput`; the schema file
  carries compile-time key assertions checked by `tsc --noEmit` (T5/T6).
- **Fail-fast env validation** in `task-api/src/config.ts` + `src/schemas/env.ts`: bad `PORT` exits 1
  with a prettified issue list (T7).
- **Hand-written validation removed**: `src/validation/task.validation.ts` deleted; `req.body` no
  longer appears in application code (T8).
- **Tests** grew from 22 to 29 across 4 suites (T1, T9), including the 7 tests in
  `tests/validation.test.ts` (T4).
- **Bruno** requests updated/added for field-level details, invalid query bounds and unknown fields;
  the collection was not executed (T10).

## Why it's built this way (key decisions)

- **Why this create/update split, specifically?** One strict base object is the single definition;
  `createTaskSchema` only `.extend`s the two fields that need defaults, and `updateTaskSchema` is
  `.partial()` plus a non-empty `.refine()`. The alternative — writing each request shape and its
  checks by hand — is what M05 shipped and M08 had to remove. T2 proves the composition keeps
  strictness: an unknown key is rejected and defaults/trimming still apply.
  The concrete payoff: `POST` with `{ title: "", status: "nope", userId: 0, extra: true }` returns
  four details (`title`, `status`, `userId`, `(root)`), not a generic failure (T12).
- **How did you work around `req.query` being read-only in Express 5?** The middleware never assigns
  to it. It parses `req.query` into `req.valid.query`, and handlers call
  `validated(req, "query", listTasksQuerySchema)`, which returns the schema's output type. Body and
  params go into the same bag, so PATCH can validate both in one call and report both failures at
  once (T4, T12).
- **How did you keep the Zod schema and Prisma type aligned?** The service maps Zod input into
  Prisma input objects with `satisfies`, and the schema file asserts at compile time that every
  create field is a real `Prisma.TaskUncheckedCreateInput` key. `tsc --noEmit` is the gate (T5/T6).
  Without it, renaming `userId` in one layer and not the other would compile until runtime.
- **Why map errors in `errors.ts` instead of the middleware?** `toFieldDetails()` is the only Zod
  formatter; `toAppError()` calls it, so a `ZodError` from any future schema gets the same envelope
  and the same literal message without a second implementation (T3).
- **Why strict objects?** Silently stripping unknown keys hides client bugs. In T2 the unknown key
  `extra` is reported as `Unrecognized key: "extra"` rather than dropped, and T12/T13 show that
  same strictness surfacing as a 400 to the client.

## How to build it (teach it to the next trainee)

Goal: make a typed validation boundary you cannot bypass by accident.

1. **Start from one strict field set.** Define the task fields once with `z.strictObject`, then
   derive the variants. Keep defaults on the derived create schema only, and keep the update schema
   partial with a non-empty refinement. Verify before wiring anything:

   ```bash
   cd task-api
   npx tsx --eval "
   import { createTaskSchema } from './src/schemas/task.ts';
   console.log(createTaskSchema.safeParse({ title: 'x', userId: 1, extra: true }).success);
   "
   ```

   Expected from T2: `false` — unknown keys survive `.extend` as a rejection.

2. **Build the middleware around sources, not around body.** Accept `{ body, params, query }`, loop
   over the sources present, and collect issues from every source before failing once. Store parsed
   results on a side channel. In Express 5, `req.query` is a getter; assigning to it throws, so use
   `req.valid` (or `res.locals`). Augment the Express `Request` type so the bag is typed.

3. **Give handlers one way in.** Export a small `validated(req, source, schema)` helper that returns
   `z.output<typeof schema>`. Handlers should never read `req.body`, `req.params` or `req.query`
   directly. Passing the schema into the helper is what ties the handler to the contract: rename a
   field and `tsc --noEmit` points at the handler (T5/T6).

4. **Format errors once.** Flatten `ZodError` into `{ path, message }`; use `(root)` for
   form-level issues such as unknown keys and cross-field refinements. Keep the envelope's literal
   `VALIDATION_ERROR` message stable, because clients and tests assert it (T3, T12).

5. **Delete the old validation as you wire each route.** Do not leave both layers active. Then prove
   removal with greps, not memory (T8):

   ```bash
   grep -rn "if (!body\.\|if (!req\.body\|Number.isInteger\|Array.isArray" src/ | grep -v generated
   grep -rn "req\.body" src/
   ```

   In T8 the first grep only matched unrelated logger/Prisma helpers; the second only matched a
   comment.

6. **Align with Prisma at the boundary.** Convert Zod input to Prisma input in one mapper per
   operation, with `satisfies`. Do not hand Prisma a request object. Assert field-key equality at
   compile time so drift fails `tsc --noEmit` (T5/T6).

7. **Validate the environment once.** Parse `process.env` in `config.ts`, print a prettified error
   and `process.exit(1)` on failure. Prove it with a bad value (T7):

   ```bash
   PORT=not-a-number npx tsx --eval "import('./src/config.ts')"
   ```

   Expected: exit 1 and `✖ PORT must be a number`.

8. **Run the gates and keep the output.** `lint`, `format:check`, `build`, `test` all passed; the
   suite ended at 4 suites / 29 tests (T9, T11). `npm audit` reports 19 advisories including one
   critical transitive `cross-spawn` in the Jest toolchain (T11) — record it honestly rather than
   claiming a clean audit.

## Concepts worth explaining

- **`z.infer` vs hand-written request types (my words).** A hand-written interface describes what
  you *hope* arrives; `z.infer` describes what the parser *proved* arrived. The schema is the only
  source, so the runtime check and the compile-time type cannot disagree. In this build the handler
  gets its input from `z.output<typeof createTaskSchema>` via `validated()`, and the compile-time
  assertions in `src/schemas/task.ts` fail the build if the derived input type stops matching the
  schema or the Prisma keys (T5/T6). That is the difference between "the type says title is a
  string" and "title has been trimmed and checked before the type existed".
- **Zod is the request contract, Prisma is the persistence contract (my words).** Zod owns the edge:
  unknown keys, types, coercions, ISO dates, cross-field rules. Prisma owns storage: columns,
  relations, constraints. Keeping one mapper between them (`toCreateData`/`toUpdateData`, T5/T6)
  means a request field rename cannot silently reach SQL. T3/T12 show the request-contract side
  clearly: Zod failures are 400 `VALIDATION_ERROR` with field `details`, and nothing in that path
  touches the database. Database and persistence failures stay a separate family handled by the
  existing central handler — this module's evidence does not re-test the Prisma codes.

## What tripped me up

- **Strictness changes the client contract.** Unknown body or query keys now return 400 instead of
  being silently dropped (T2, T12). That is the intended v3 behaviour, but any old client sending
  extra fields will notice immediately.
- **`null` is not `optional`.** PATCH with `{ dueDate: null }` returns 400 even though the service
  code has a branch for a null date (T13). Clearing a nullable field needs an explicit contract
  decision; `optional()` only means "absent".
- **`req.query` is a getter in Express 5.** The M05/M07 habit of assigning parsed query back onto
  `req.query` does not work; every source has to live somewhere else (T4).
- **The audit gate was not clean and is not mine to fix here.** `npm audit` exits 1 with 19
  advisories (18 moderate, 1 critical) under Jest's dev toolchain; the only offered fix is a
  breaking downgrade, and the lockfile was not touched by M08 (T11).
- **Bruno was not executed.** The request files exist and are updated, but the CLI is not installed
  in this environment, so no Bruno transcript is in the evidence. Supertest covers the same
  contract (T10, T9).
- **Runtime drift.** All evidence was captured on Node `v26.13.0` while the project pins `24` in
  `task-api/.nvmrc` (T1). The commands still passed, but the pinned runtime is the one that counts.

## Checkpoint evidence

### v3 merged by pull request

**Not yet.** EVIDENCE.md records no commit, branch or PR for M08: the workflow requires an explicit
`/commit`, and no commit was made. The only commit in the log is the v2 baseline
`5b7f0211c09a91713f0e23e3a2d6699b0a305605` (T1). Do not read this section as a merge claim.

### `tsc --noEmit` proving handler types come from `z.infer`

(T5/T6)

```text
> task-api-scaffold@0.1.0 build
> tsc --noEmit
```

`src/schemas/task.ts` contains `Expect<Equal<...>>` assertions for the create/update output types
and for create keys against `Prisma.TaskUncheckedCreateInput`; `validated(req, source, schema)`
returns `z.output<typeof schema>`.

### No manual `if (!body.title)` checks remain

(T8)

```text
src/middleware/http-logger.ts:16:    return typeof id === "string" ? id : randomUUID();
src/errors.ts:60:  return typeof code === "string" ? code : undefined;
```

Those two hits are a logger fallback and Prisma error-code narrowing, not request validation. The
old `src/validation/` directory no longer exists, and `grep -rn "req\.body" src/` matches only a
comment.

### Invalid input never reaches Prisma

(T4, T9, T12, T13)

The route layer validates each source it reads before the handler runs; T12/T13 show rejection on
create, list and PATCH. Live rejection probes:

```text
bad status -> 400 { path: 'status', message: 'Status must be one of "todo", "in_progress" or "done"' }
array body -> 400 VALIDATION_ERROR
clear dueDate -> 400 [ { path: 'dueDate', message: 'dueDate must be an ISO 8601 date-time' } ]
```

### 400 responses carry field-level `details` in the exact M05 shape

(T3, T12)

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

Every detail in the captured payload has exactly `path` and `message` — no Zod issue codes or
expected values leak into the envelope (T12).

### Quality gates

(T11)

```text
npm run lint:         exit 0
npm run format:check: exit 0
npm run build:        exit 0 (tsc --noEmit)
npm test:             4 suites passed, 29 tests passed
npm audit:            exit 1 — 19 vulnerabilities (18 moderate, 1 critical, dev toolchain)
```

## What I'd do differently

- Capture the branch/commit/PR as part of the evidence run so "v3 merged by PR" is a transcript,
  not a promise. Right now that gate is visibly open.
- Execute the Bruno collection in the same environment and paste the run, instead of saying the
  files are updated but unrun (T10).
- Decide nullable-field PATCH semantics before writing the schema, so `dueDate: null` is either a
  supported clear or an explicitly documented rejection (T13).
- Run the evidence commands under the pinned Node 24, not only the machine default 26, so the
  runtime line matches `task-api/.nvmrc` (T1).
- If the request schemas ever nest, replace `flattenError` with an issue walker that keeps nested
  paths; the current formatter is correct only for flat bodies.
