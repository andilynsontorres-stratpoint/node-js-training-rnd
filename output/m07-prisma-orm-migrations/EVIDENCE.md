# M07 Evidence — Prisma ORM & Migrations

Real command output captured during `/apply`. Append-only.

## T1 — Setup / baseline (Prisma 7 pinned) 
- when: 2026-12-12T09:20:00Z (local) · runtime: Node (repo pinned via .nvmrc / task-api engines)
- command: `cd task-api && node -v && npx prisma@7 --version`
- exit: (captured below)
- output:

v26.13.0
Loaded Prisma config from prisma7.config.ts.

Prisma schema loaded from prisma/schema.prisma.
prisma               : 7.10.1
@prisma/client       : 7.10.1
Operating System     : darwin
Architecture         : arm64
Node.js              : v26.13.0
TypeScript           : 7.0.2
Query Compiler       : enabled
PSL                  : @prisma/prisma-schema-wasm 8.1.0-1.d1b3f377ca835d73fd50954a5e22128b9ebdd6b8
Schema Engine        : schema-engine-cli d1b3f377ca835d73fd50954a5e22128b9ebdd6b8 (at node_modules/@prisma/engines/schema-engine-darwin-arm64)
Default Engines Hash : d1b3f377ca835d73fd50954a5e22128b9ebdd6b8
Studio               : 0.33.0
Prisma CLI Path      : /Users/andilynson.torres/Desktop/strat-files/projects/node-js-training-rnd/task-api/node_modules/prisma
```
v26.13.0
Loaded Prisma config from prisma7.config.ts.

Prisma schema loaded from prisma/schema.prisma.
prisma               : 7.10.1
@prisma/client       : 7.10.1
Operating System     : darwin
Architecture         : arm64
Node.js              : v26.13.0
TypeScript           : 7.0.2
Query Compiler       : enabled
PSL                  : @prisma/prisma-schema-wasm 8.1.0-1.d1b3f377ca835d73fd50954a5e22128b9ebdd6b8
Schema Engine        : schema-engine-cli d1b3f377ca835d73fd50954a5e22128b9ebdd6b8 (at node_modules/@prisma/engines/schema-engine-darwin-arm64)
Default Engines Hash : d1b3f377ca835d73fd50954a5e22128b9ebdd6b8
Studio               : 0.33.0
Prisma CLI Path      : /Users/andilynson.torres/Desktop/strat-files/projects/node-js-training-rnd/task-api/node_modules/prisma
```
## T2 — Second migration (add column) + hand-edited migration (--create-only)
- when: 2026-12-12T09:21:10Z (local)
- commands:
  - `cd task-api && npx prisma@7 migrate dev --name add-completed-at --create-only`
  - `cd task-api && npx prisma@7 migrate dev` (apply add_completed_at)
  - `cd task-api && npx prisma@7 migrate dev --create-only --name hand-edit-completed-at-index` (generated, then hand-edited SQL)
  - `cd task-api && npx prisma@7 migrate dev` (apply hand-edited migration)
- exit: 0
- output (key excerpts):
```
Prisma Migrate created the following migration without applying it 20261212092025_add_completed_at
...
Applying migration `20261212092025_add_completed_at`
...
Prisma Migrate created the following migration without applying it 20261212092104_hand_edit_completed_at_index
...
Applying migration `20261212092104_hand_edit_completed_at_index`
Your database is now in sync with your schema.
```
- migration SQL (add column):
```sql
-- AlterTable
ALTER TABLE "Task" ADD COLUMN "completedAt" DATETIME;
```
- migration SQL (hand-edited --create-only):
```sql
-- Hand-edited migration (--create-only): add a partial index for open tasks.
-- Prisma generates full indexes from @@index, but this partial index (only rows
-- where completedAt IS NULL) is a manual SQLite optimization for common "open tasks"
-- queries. This demonstrates --create-only + hand-editing SQL safely.
CREATE INDEX "Task_open_completedAt_null_idx" ON "Task"("status", "createdAt") WHERE "completedAt" IS NULL;
```
## T3 — Prisma service layer + Zod request contract (v2)
- when: 2026-12-12T09:28:00Z (local)
- changes:
  - added `task-api/src/services/tasks.service.ts` (Prisma-backed list/create/get/update/delete; list returns `{data, meta}` with filters/sort/pagination)
  - rewired `task-api/src/routes/tasks.ts` to use `validate()` + Zod schemas
  - rewired `task-api/src/handlers/tasks.handlers.ts` to call service (no raw req.body to Prisma)
  - updated `task-api/src/schemas/task.ts` and `task-api/src/types/task.ts` (Zod contract + inferred types)
  - removed in-memory store `task-api/src/store/tasks.store.ts`; left `task-api/src/validation/task.validation.ts` as compatibility note
  - updated `task-api/prisma/seed.ts` (idempotent upserts; includes completedAt/dates/priorities)
  - updated tests/helpers for DB-backed runs (test.db) and Bruno IDs to numeric
- note: Prisma P2002/P2025/P2003 mapping kept in existing central handler (`task-api/src/errors.ts` / middleware) — no new handler.

## T4 — Quality gates (task-api)
- command: `cd task-api && npm run lint`
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 lint
> eslint .
```

- command: `cd task-api && npm run format:check` (before format)
- exit: 1 (tests/tasks.test.ts needed formatting)
- output:
```
Checking formatting...
[warn] tests/tasks.test.ts
[warn] Code style issues found in the above file. Run Prettier with --write to fix.
```

- command: `cd task-api && npm run format`
- exit: 0 (formatted tests/tasks.test.ts)

- command: `cd task-api && npm run format:check` (after format)
- exit: 0

- command: `cd task-api && npm run build` (`tsc --noEmit`)
- exit: 0

- command: `cd task-api && node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand`
- exit: 0
- output (summary):
```
Test Suites: 3 passed, 3 total
Tests:       22 passed, 22 total
Snapshots:   0 total
Time:        1.062 s, estimated 5 s
Ran all test suites.
```

## T5 — Seed idempotency (dev.db)
- command: `cd task-api && npm run db:seed` (run twice)
- exit: 0 both runs
- output:
```
> task-api-scaffold@0.1.0 db:seed
> tsx prisma/seed.ts
Seed complete (idempotent)
```
```
> task-api-scaffold@0.1.0 db:seed
> tsx prisma/seed.ts
Seed complete (idempotent)
```
## T6 — Migration status
- command: `cd task-api && npx prisma@7 migrate status --config prisma7.config.ts`
- exit: 0
- output:
```
3 migrations found in prisma/migrations
Database schema is up to date!
```

## T7 — migrate reset (BLOCKED pending explicit user consent)
- attempted command: `cd task-api && npx prisma@7 migrate reset --force --config prisma7.config.ts`
- result: NOT EXECUTED (blocked by agent safety guard)
- reason: `migrate reset` irreversibly destroys all data in the target database. It is only safe for development databases.
- assessment: target is local dev SQLite (`task-api/dev.db`, from prisma7.config.ts / .env). This appears to be a development database, not production; reset is appropriate for M07 DoD evidence if you consent.
- to proceed: reply with an explicit confirmation like `yes, reset dev.db` (exact text) and I will rerun with the required consent env var.

## T8 — Format check (after fix) + generate
- command: `cd task-api && npm run format:check`
- exit: 0 (after formatting tests/tasks.test.ts)
- command: `cd task-api && npm run db:generate`
- exit: 0

## T9 — Audit (attempted)
- command: `cd task-api && npm audit --audit-level=high`
- exit: 1 (network/registry lookup failure in environment, not a confirmed vulnerability result)
- output:
```
npm warn audit request to https://registry.npmjs.org/-/npm/v1/security/advisories/bulk failed, reason: getaddrinfo ENOTFOUND registry.npmjs.org
npm error audit endpoint returned an error
```

## Notes / deferred
- Bruno collection updated for v2 contract realities (numeric task IDs from Prisma/SQLite autoincrement; create keeps default userId=1 for M05-style body). Bruno CLI not executed in this environment; collection files kept/updated.
- `migrate reset --force` evidence is pending your explicit consent (see T7). Reply with: `yes, reset dev.db`
## T10 — Validate pass (post-fix)
- fix: removed `console` usage from `task-api/prisma/seed.ts` (replaced with `process.stdout/stderr`) to satisfy repo "no console.log" rule; lint still passes.
- command: `cd task-api && npm run lint`
- exit: 0
- note: migrate reset still blocked pending explicit user confirmation (`yes, reset dev.db`).
## T11 — migrate reset + seed rebuild (explicit user consent)
- when: 2026-12-12T09:32:00Z (local)
- user consent: "yes" (explicit confirmation to run reset against local dev SQLite)
- command: `cd task-api && PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION='yes' npx prisma@7 migrate reset --force --config prisma7.config.ts`
- target: local dev SQLite `task-api/dev.db` (from prisma7.config.ts/.env) — development DB
- exit: 0
- output:
```
Loaded Prisma config from prisma7.config.ts.

Prisma schema loaded from prisma/schema.prisma.
Datasource "db": SQLite database "dev.db" at "file:./dev.db"

Applying migration `20261125000000_init`
Applying migration `20261212092025_add_completed_at`
Applying migration `20261212092104_hand_edit_completed_at_index`

Database reset successful

The following migration(s) have been applied:

migrations/
  └─ 20261125000000_init/
    └─ migration.sql
  └─ 20261212092025_add_completed_at/
    └─ migration.sql
  └─ 20261212092104_hand_edit_completed_at_index/
    └─ migration.sql
```

- follow-up command: `cd task-api && npm run db:seed`
- exit: 0
- output:
```
> task-api-scaffold@0.1.0 db:seed
> tsx prisma/seed.ts

Seed complete (idempotent)
```
