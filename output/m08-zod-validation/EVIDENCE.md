# M08 EVIDENCE — Zod Validation & Type Inference (Task API v3)

Build location: `task-api/` (M05+ precedent: the module folder holds artifacts only).

## T1 — Recon and baseline (v2 before M08 changes)

- when: 2026-12-14
- runtime: machine default `Node v26.13.0`; pinned runtime `task-api/.nvmrc` = `24`
- commit: `5b7f0211c09a91713f0e23e3a2d6699b0a305605`
- command: `node -v && cat .nvmrc && npm ls zod`
- exit: 0
- output:
```
v26.13.0
24
task-api-scaffold@0.1.0 /Users/andilynson.torres/Desktop/strat-files/projects/node-js-training-rnd/task-api
└── zod@4.6.7
```

- command: `grep -rn "if (!body\.\|if (!req\.body\|typeof .*=== \"string\"\|Number.isInteger\|Array.isArray" src/ | grep -v generated`
- exit: 0 (matches only outside request-validation paths)
- output:
```
src/middleware/http-logger.ts:16:    return typeof id === "string" ? id : randomUUID();
src/errors.ts:60:  return typeof code === "string" ? code : undefined;
```

- command: `npm run lint`
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 lint
> eslint .
```

- command: `npm run format:check`
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
```

- command: `npm run build`
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 build
> tsc --noEmit
```

- command: `npm test`
- exit: 0
- output (summary lines):
```
Test Suites: 3 passed, 3 total
Tests:       22 passed, 22 total
Snapshots:   0 total
Time:        2.568 s
Ran all test suites.
```

## T2 — Strict composed request schemas (`src/schemas/task.ts`)

- when: 2026-12-14
- runtime: Node v26.13.0 (machine default; pinned 24)
- command:
```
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
- exit: 0
- output:
```
create rejects unknown key: true [{"code":"unrecognized_keys","keys":["extra"],"path":[],"message":"Unrecognized key: \"extra\""}]
create trims + defaults: {"title":"Ship M08","status":"todo","userId":1}
update rejects empty body: true
update accepts partial: {"status":"done"}
query coercion + defaults: {"page":2,"pageSize":5,"sort":"createdAt","order":"desc"}
```

- note: composition survives strictness — `createTaskSchema` is `taskBaseSchema.extend(...)`, `updateTaskSchema` is `.partial().refine(...)`, both still reject unknown keys. Validated by the `tests/validation.test.ts` cases below.

## T3 — ZodError → fixed `details` shape (`src/errors.ts`)

- when: 2026-12-14
- command:
```
npx tsx --eval "
import { createTaskSchema } from './src/schemas/task.ts';
import { toFieldDetails } from './src/errors.ts';
const result = createTaskSchema.safeParse({ title: '', status: 'nope', userId: 0, extra: true });
if (!result.success) console.log(JSON.stringify(toFieldDetails(result.error), null, 2));
"
```
- exit: 0
- output:
```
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
```

- note: `toFieldDetails` is the only Zod formatting implementation; `toAppError` calls it, so a `ZodError` thrown anywhere maps to the same 400 envelope.

## T4 — Typed `validate({ body, params, query })` middleware

- when: 2026-12-14
- command: `npm test -- tests/middleware.test.ts`
- exit: 0
- output:
```
Test Suites: 1 passed, 1 total
Tests:       5 passed, 5 total
```

- command: `npm test -- tests/validation.test.ts`
- exit: 0
- output:
```
Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
```

- note: parsed values live on `req.valid` because Express 5 exposes `req.query` as a read-only getter. `validated(req, source, schema)` returns `z.output<typeof schema>`, so handler inputs stay tied to the schema.

## T5/T6 — Handlers, routes, and Prisma alignment

- when: 2026-12-14
- command: `npm run build` (`tsc --noEmit`)
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 build
> tsc --noEmit
```

- note: `src/schemas/task.ts` contains compile-time assertions (`Expect<Equal<...>>`) proving `CreateTaskInput`/`UpdateTaskInput` are the schema outputs and that every create field exists on `Prisma.TaskUncheckedCreateInput`. `src/services/tasks.service.ts` maps Zod input to `Prisma.TaskUncheckedCreateInput` / `Prisma.TaskUpdateInput` with `satisfies`.

## T7 — Env validation fails fast (`src/config.ts`, `src/schemas/env.ts`)

- when: 2026-12-14
- command: `PORT=not-a-number npx tsx --eval "import('./src/config.ts')"`
- exit: 1
- output (stderr):
```
Invalid environment configuration:
✖ PORT must be a number
  → at PORT
```

## T8 — Hand-written validation removed

- when: 2026-12-14
- command: `rm src/validation/task.validation.ts && rmdir src/validation`
- exit: 0
- command: `ls src/validation`
- exit: 1
- output:
```
ls: src/validation: No such file or directory
```
- command: `grep -rn "if (!body\.\|if (!req\.body\|typeof .*=== \"string\"\|Number.isInteger\|Array.isArray" src/ | grep -v generated`
- exit: 0 (only non-request-validation hits shown)
- output:
```
src/middleware/http-logger.ts:16:    return typeof id === "string" ? id : randomUUID();
src/errors.ts:60:  return typeof code === "string" ? code : undefined;
```
- command: `grep -rn "req\.body" src/`
- exit: 0
- output:
```
src/types/express.d.ts:3:// validated() in src/middleware/validate.ts, never through req.body directly.
```

## T9 — Test suite (29 tests)

- when: 2026-12-14
- command: `npm test`
- exit: 0
- output:
```
Test Suites: 4 passed, 4 total
Tests:       29 passed, 29 total
```

## T10 — Bruno collection contract checks

- when: 2026-12-14
- command: `ls bruno/tasks-*.bru`
- output:
```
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
```
- note: Bruno CLI is not installed here, so the collection was not executed in this run. The same contract is proven by Supertest in T4/T9.

## T11 — Full quality gates

- when: 2026-12-14
- command: `npm run lint`
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 lint
> eslint .
```

- command: `npm run format:check`
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!
```

- command: `npm run build`
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 build
> tsc --noEmit
```

- command: `npm test`
- exit: 0
- output:
```
Test Suites: 4 passed, 4 total
Tests:       29 passed, 29 total
```

- command: `npm audit`
- exit: 1 (pre-existing dev-toolchain advisories; no production dependency added by this module)
- output:
```
19 vulnerabilities (18 moderate, 1 critical)
```
- detail: the critical advisory is transitive `cross-spawn` under Jest's dev toolchain (Windows argument-injection advisories), published after the pinned manifest was written. `package-lock.json` was not modified by M08; `zod@4.6.7` was already pinned. Fixing it requires a Jest/toolchain bump, which is outside this module's scope.

## T12 — Live v3 400 payloads

- when: 2026-12-14
- command:
```
LOG_LEVEL=fatal NODE_ENV=test DATABASE_URL=file:./test.db npx tsx --eval "
import request from 'supertest';
import { createApp } from './src/app.ts';
(async () => {
  const app = createApp();
  const create = await request(app).post('/api/v1/tasks').send({ title: '', status: 'nope', userId: 0, extra: true });
  console.log('POST /api/v1/tasks ->', create.status);
  console.log(JSON.stringify(create.body, null, 2));
  const list = await request(app).get('/api/v1/tasks?pageSize=101');
  console.log('GET /api/v1/tasks?pageSize=101 ->', list.status);
  console.log(JSON.stringify(list.body, null, 2));
  process.exit(0);
})();
"
```
- exit: 0
- output:
```
POST /api/v1/tasks -> 400
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "50e21474-137d-47e4-bbb4-e47af98f5441",
    "details": [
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
  }
}
GET /api/v1/tasks?pageSize=101 -> 400
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "requestId": "12d62d3e-5783-4aeb-9655-b09882f8ee7d",
    "details": [
      {
        "path": "pageSize",
        "message": "pageSize must be at most 100"
      }
    ]
  }
}
```

## T13 — Validate-stage probes (rejection before business logic)

- when: 2026-12-14
- command:
```
LOG_LEVEL=fatal NODE_ENV=test DATABASE_URL=file:./test.db npx tsx --eval "
import request from 'supertest';
import { createApp } from './src/app.ts';
(async () => {
  const app = createApp();
  const badStatus = await request(app).get('/api/v1/tasks?status=nope');
  console.log('bad status ->', badStatus.status, badStatus.body.error.details?.[0]);
  const arrayBody = await request(app).post('/api/v1/tasks').send([]);
  console.log('array body ->', arrayBody.status, arrayBody.body.error.code);
  const clearDue = await request(app).patch('/api/v1/tasks/1').send({ dueDate: null });
  console.log('clear dueDate ->', clearDue.status, clearDue.body.error?.details ?? clearDue.body);
  process.exit(0);
})();
"
```
- exit: 0
- output:
```
bad status -> 400 {
  path: 'status',
  message: 'Status must be one of "todo", "in_progress" or "done"'
}
array body -> 400 VALIDATION_ERROR
clear dueDate -> 400 [
  { path: 'dueDate', message: 'dueDate must be an ISO 8601 date-time' }
]
```
