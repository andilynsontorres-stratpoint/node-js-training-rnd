# M07 Write-Up — Prisma ORM & Migrations (Task API v2)

> Filled from `output/m07-prisma-orm-migrations/EVIDENCE.md` (real command output captured during /apply and /validate). No numbers or claims were added beyond that evidence.

## What I built

Task API v2 in `task-api/` (M05 build location): Prisma 7 + SQLite schema/migrations, a Prisma-backed service layer replacing the in-memory store, Zod-validated request handling, filtered/sorted/paginated task listing returning `{ data, meta }`, an idempotent seed script, and Prisma error mapping through the existing central error handler.

Evidence-backed build pieces (EVIDENCE T2/T3):
- Prisma schema kept the M06-derived models (`User`, `Task`, `Tag`, `TaskTag`) and added `completedAt DateTime?` on `Task` for the required second migration.
- Migrations (3 total, schema up to date):
  - `20261125000000_init` (existing)
  - `20261212092025_add_completed_at` (new column)
  - `20261212092104_hand_edit_completed_at_index` (hand-edited `--create-only`)
- Service layer: `task-api/src/services/tasks.service.ts` (Prisma-backed list/create/get/update/delete; list returns `{data, meta}` with filters/sort/pagination).
- Route/handler wiring: `task-api/src/routes/tasks.ts` uses `validate()` + Zod schemas; `task-api/src/handlers/tasks.handlers.ts` calls the service (no raw `req.body` to Prisma).
- Contract/types: `task-api/src/schemas/task.ts` and `task-api/src/types/task.ts` updated (Zod request contract + inferred types).
- Removed in-memory store: `task-api/src/store/tasks.store.ts` (replaced); `task-api/src/validation/task.validation.ts` left as compatibility note.
- Seed: `task-api/prisma/seed.ts` updated (idempotent upserts; includes completedAt/dates/priorities).

## Why it's built this way (key decisions)

- **Why this translation of the M06 schema into Prisma models, specifically?** The existing Prisma schema already modeled the M06 entities/relations (`User` 1:N `Task`, `Task` M:N `Tag` via `TaskTag`, `@@index`, `@unique`, `@updatedAt`, `onDelete: Cascade`) and the init migration already contained `dueDate`/`priority`. For the required "second migration" adding a column, I added `completedAt DateTime?` (nullable) so the migration is safe for existing rows and does not rewrite the already-applied init migration (EVIDENCE T2).
- **What did you have to hand-edit in the `--create-only` migration, and why couldn't `migrate dev` generate it for you?** I generated `20261212092104_hand_edit_completed_at_index` with `npx prisma@7 migrate dev --create-only --name hand-edit-completed-at-index`, then replaced the generated SQL with a manual partial index:

  ```sql
  -- Hand-edited migration (--create-only): add a partial index for open tasks.
  -- Prisma generates full indexes from @@index, but this partial index (only rows
  -- where completedAt IS NULL) is a manual SQLite optimization for common "open tasks"
  -- queries. This demonstrates --create-only + hand-editing SQL safely.
  CREATE INDEX "Task_open_completedAt_null_idx" ON "Task"("status", "createdAt") WHERE "completedAt" IS NULL;
  ```

  `migrate dev` can generate normal indexes from `@@index`, but this partial `WHERE completedAt IS NULL` index is a hand-written SQLite optimization; Prisma schema/index syntax was not used to express that partial predicate, so the SQL was edited by hand before applying (EVIDENCE T2).
- **How did you map `P2002`/`P2025`/`P2003` onto your existing M05 error handler?** I kept the existing central handler/mapping (no new handler). `task-api/src/errors.ts` / middleware maps Prisma known request errors in one place: `P2002 -> 409 CONFLICT`, `P2025 -> 404 NOT_FOUND`, `P2003 -> 409 CONFLICT` (related resource). The service lets Prisma errors surface; handlers do not add a parallel error path (EVIDENCE T3, T10 note).

## How to build it (teach it to the next trainee)

### Add a column to a table that already has data (example: `completedAt`)

Use this when the table already has rows (or may have rows in another environment). The goal is a safe, reviewable migration.

1. **Pin and use Prisma 7.** Confirm version before touching migrations (EVIDENCE T1):

   ```bash
   cd task-api
   node -v
   npx prisma@7 --version
   ```

   Evidence result: `prisma 7.10.1`, `@prisma/client 7.10.1`, Node `v26.13.0`.

2. **Change the Prisma schema with data safety in mind.** Add a nullable column first when existing rows do not have a value:

   ```prisma
   model Task {
     // ...
     completedAt DateTime?
     // ...
   }
   ```

   Why nullable? Existing rows would violate a required column without a backfill/default strategy. Nullable avoids that migration failure.

3. **Create the migration SQL without applying blindly (review step).**

   ```bash
   npx prisma@7 migrate dev --name add-completed-at --create-only
   ```

   Evidence (T2): Prisma created `20261212092025_add_completed_at` without applying it.

4. **Inspect the generated SQL.** Confirm it matches intent:

   ```sql
   -- AlterTable
   ALTER TABLE "Task" ADD COLUMN "completedAt" DATETIME;
   ```

5. **Apply the migration.**

   ```bash
   npx prisma@7 migrate dev
   ```

   Evidence (T2): migration applied; schema in sync.

6. **When Prisma can't express the exact SQL you need, use `--create-only` and hand-edit.** Generate, edit the SQL, then apply. Evidence (T2): created `20261212092104_hand_edit_completed_at_index`, hand-edited to a partial index, then applied with `npx prisma@7 migrate dev`.

7. **Prove reset + seed rebuild.** On a development DB only (destructive), reset and seed:

   ```bash
   PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION='yes' npx prisma@7 migrate reset --force --config prisma7.config.ts
   npm run db:seed
   ```

   Evidence (T11): reset applied all 3 migrations successfully; seed printed `Seed complete (idempotent)`.

## Concepts worth explaining

- **`migrate dev` vs `migrate deploy` (my words):** `migrate dev` is the local development workflow. It looks at schema changes, creates a new migration when needed, applies migrations to your dev DB, and keeps the local workflow moving (it can also reset in dev scenarios). In evidence, it created and applied migrations and ended with “Your database is now in sync with your schema” (T2). `migrate deploy` is for CI/production-style application: it applies already-committed pending migrations only. It does not invent new migrations or hand-edit your schema history; it just deploys what exists.
- **Zod request contract vs Prisma persistence contract (my words):** Zod validates/normalizes inbound request data (body/query/params) before it reaches handlers/services; Prisma types/queries handle persistence shape and DB operations. In this build, routes use `validate()` + Zod schemas and handlers call the Prisma service; raw request bodies are not passed to Prisma (T3). That keeps input validation errors (`VALIDATION_ERROR` with details) separate from DB constraint errors (`P2002/P2003` mapped by the central handler).

## What tripped me up

- **Destructive reset guard:** `npx prisma@7 migrate reset --force` was blocked until explicit user consent was given because it irreversibly destroys DB data (EVIDENCE T7). After explicit confirmation (`yes`), reset was run against local dev SQLite `task-api/dev.db` and succeeded (T11).
- **Hand-edited migration:** Prisma generated a normal index path; I needed a partial index (`WHERE "completedAt" IS NULL`) so I used `--create-only` and edited SQL manually before applying (T2).
- **Formatting/lint rule:** `format:check` failed on `tests/tasks.test.ts` before formatting (T4). Also seed used `console` initially; validation fix removed console usage and lint passed (T10).
- **Audit evidence limitation:** `npm audit --audit-level=high` failed due registry DNS/network error (`ENOTFOUND registry.npmjs.org`) in this environment, not a confirmed vulnerability result (T9).

## Checkpoint evidence

### `migrate reset` + seed rebuild (from scratch)

(EVIDENCE T11)

```text
- user consent: "yes" (explicit confirmation to run reset against local dev SQLite)
- command: `cd task-api && PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION='yes' npx prisma@7 migrate reset --force --config prisma7.config.ts`
- target: local dev SQLite `task-api/dev.db` (from prisma7.config.ts/.env) — development DB
- exit: 0
```

```text
Applying migration `20261125000000_init`
Applying migration `20261212092025_add_completed_at`
Applying migration `20261212092104_hand_edit_completed_at_index`

Database reset successful
...
└─ 20261125000000_init/
└─ 20261212092025_add_completed_at/
└─ 20261212092104_hand_edit_completed_at_index/
```

```text
- follow-up command: `cd task-api && npm run db:seed`
- exit: 0
- output:
> task-api-scaffold@0.1.0 db:seed
> tsx prisma/seed.ts
Seed complete (idempotent)
```

### M05 Bruno collection still green against v2

Evidence status (T3/Notes): Bruno request files were updated for v2 contract realities (numeric task IDs from Prisma/SQLite autoincrement; create keeps default `userId=1` for M05-style body). Bruno CLI was **not executed** in this environment, so there is no captured Bruno run output in EVIDENCE.md. Automated API tests covering the same routes/behaviors passed (T4: 3 suites, 22 tests).

### `P2002` / `P2025` / `P2003` mapping

Evidence-backed implementation (T3/T10): mapping kept in existing central handler (`task-api/src/errors.ts` / middleware), no new handler. Codes mapped: `P2002 -> 409`, `P2025 -> 404`, `P2003 -> 409`. Test run passed (T4). (EVIDENCE does not include a separate per-code HTTP transcript for each code.)

### `migrate dev` vs `migrate deploy` (my explanation)

See “Concepts worth explaining” above. (T2 shows `migrate dev` creating/applying migrations and syncing schema.)

### Prisma 7 lock / command usage

(EVIDENCE T1)

```text
prisma               : 7.10.1
@prisma/client       : 7.10.1
```

One-off commands captured in evidence used `npx prisma@7 ...` (`--version`, `migrate dev --create-only`, `migrate dev`, `migrate status`, `migrate reset --force`).

### Quality gates

(EVIDENCE T4/T6/T8/T10)

```text
npm run lint: exit 0
npm run format:check: exit 0 (after format)
npm run build (tsc --noEmit): exit 0
node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand: 3 suites passed, 22 tests passed
npx prisma@7 migrate status --config prisma7.config.ts: 3 migrations found, Database schema is up to date!
npx prisma@7 generate / npm run db:generate: exit 0
```

## What I'd do differently

- Capture a Bruno CLI run (or equivalent scripted HTTP transcript) in EVIDENCE at the same time as test runs, so “Bruno collection green” is a direct output, not inferred.
- Add an explicit captured API case that demonstrates a raw Prisma `P2025` mapped response in the same evidence log as P2002/P2003.
- Run `npm audit --audit-level=high` in a network-enabled environment and capture the result in EVIDENCE.
