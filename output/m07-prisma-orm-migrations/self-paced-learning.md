# M07 Self-Paced Learning — Prisma ORM & Migrations (Task API v2)

A self-paced lab for Module 7. You will replace an in-memory Express Task API store with a Prisma 7 + SQLite persistence layer: schema translation, migrations (including one hand-edited SQL migration), a service layer, Zod request validation, filtered/paginated listing, idempotent seeding, and Prisma error mapping through the existing central error handler.

Everything marked **Reference** comes from this module's `EVIDENCE.md` (T1–T11). Do the work yourself first; use the reference only to compare outcomes.

## How to use this

- **Time:** ~8 hours (Week 3, Days 2–4 per brief).
- **Prereqs:** M05 Task API v1 and M06 SQL schema/ERD complete. Read `modules/m07-prisma-orm-migrations/brief.md` and `modules/m07-prisma-orm-migrations/tasks.md`.
- **Rules:** Prisma is pinned to v7 (`prisma@7`, `@prisma/client@7`). Use `npx prisma@7 ...` for one-off Prisma commands. No bare `npx prisma`. Zod is the request contract; Prisma is the persistence contract. Never pass raw `req.body`/`req.query` to Prisma. Keep one central error handler/envelope.
- **Safety:** `migrate reset --force` destroys DB data. Run it only against a local development SQLite DB after explicit confirmation.
- **Evidence rule:** record real command output as you go (runtime, command, exit, output). Do not invent numbers.

## Learning objectives

By the end you should be able to:

- Set up Prisma 7 with SQLite (`better-sqlite3` adapter) and confirm pinned versions.
- Translate a relational schema into Prisma models and evolve it with migrations.
- Create and apply a normal migration and a hand-edited `--create-only` migration.
- Replace an in-memory store with a Prisma service layer while keeping handlers thin.
- Validate request body/params/query with Zod and return `{ data, meta }` for list endpoints.
- Map Prisma `P2002/P2025/P2003` through the existing central error handler.
- Rebuild a dev DB from scratch with `migrate reset` + seed.

---

## Exercise 1 — Confirm Prisma 7 baseline (maps to Setup/Research)

**EVIDENCE:** T1

### Goal
Prove the project is using the pinned Prisma 7 toolchain before creating migrations.

### Steps
1. In `task-api/`, check runtime and Prisma versions:

```bash
node -v
npx prisma@7 --version
```

2. Confirm `package.json` locks `prisma` and `@prisma/client` to v7 and scripts use the Prisma 7 config.

### Self-check
- [ ] `prisma` and `@prisma/client` report v7.
- [ ] You used `npx prisma@7` (not bare `npx prisma`).

**Reference (EVIDENCE T1):** `v26.13.0`, `prisma: 7.10.1`, `@prisma/client: 7.10.1`.

**Done when:** versions are captured in your evidence log.

---

## Exercise 2 — Add a safe column migration (maps to Build: initial/second migration)

**EVIDENCE:** T2

### Goal
Add a nullable column to an existing table using a reviewed migration.

### Concepts to review
- Why nullable columns are safer when existing rows already exist.
- `migrate dev --create-only` lets you inspect SQL before applying.
- Never edit an already-applied migration.

### Steps
1. Add a nullable field to `Task` in `prisma/schema.prisma` (example used in evidence: `completedAt DateTime?`).
2. Create migration SQL without applying it:

```bash
npx prisma@7 migrate dev --name add-completed-at --create-only
```

3. Inspect the generated SQL. It should be additive.
4. Apply migrations:

```bash
npx prisma@7 migrate dev
```

### Self-check
- [ ] New migration folder exists.
- [ ] SQL adds the column (additive, safe for existing rows).
- [ ] Migration applies cleanly.

**Reference (EVIDENCE T2):** created `20261212092025_add_completed_at`; SQL:

```sql
-- AlterTable
ALTER TABLE "Task" ADD COLUMN "completedAt" DATETIME;
```

**Done when:** schema and DB are in sync and the migration SQL is recorded.

### Stretch
Pick a different nullable column (e.g. `notes` or `archivedAt`) and justify why it is nullable.

---

## Exercise 3 — Hand-edit a `--create-only` migration (maps to Build: hand-edited migration)

**EVIDENCE:** T2

### Goal
Use `--create-only` to hand-edit SQL that Prisma would not generate for your exact need.

### Steps
1. Generate a migration with `--create-only`:

```bash
npx prisma@7 migrate dev --create-only --name hand-edit-completed-at-index
```

2. Open the generated `migration.sql` and replace/edit with intentional SQL. Evidence example (SQLite partial index):

```sql
-- Hand-edited migration (--create-only): add a partial index for open tasks.
-- Prisma generates full indexes from @@index, but this partial index (only rows
-- where completedAt IS NULL) is a manual SQLite optimization for common "open tasks"
-- queries. This demonstrates --create-only + hand-editing SQL safely.
CREATE INDEX "Task_open_completedAt_null_idx" ON "Task"("status", "createdAt") WHERE "completedAt" IS NULL;
```

3. Apply it:

```bash
npx prisma@7 migrate dev
```

### Self-check
- [ ] You can explain what you changed by hand and why.
- [ ] `migrate dev` applied the hand-edited migration.
- [ ] You did not edit an already-applied migration.

**Reference (EVIDENCE T2):** created/applied `20261212092104_hand_edit_completed_at_index`; final message `Your database is now in sync with your schema.`

**Done when:** your evidence includes the hand-edited SQL and apply output.

---

## Exercise 4 — Replace store with Prisma service + Zod validation (maps to Build: service layer/list endpoint)

**EVIDENCE:** T3, T4

### Goal
Move Task CRUD/list logic to a Prisma-backed service and keep HTTP handlers thin.

### Concepts to review
- Zod owns request contract; Prisma owns persistence contract.
- `req.query` in Express 5 is read-only; validated query should be stored safely (e.g. `res.locals`).
- List endpoint should support `status`, `q`, sorting, `page`/`pageSize`, and return `{ data, meta }`.

### Steps
1. Create `src/services/tasks.service.ts` with Prisma-backed `list/create/get/update/delete`.
2. Add/adjust Zod schemas for create/update/params/list query.
3. Wire routes through validation middleware and handlers that call the service.
4. Remove the old in-memory store once imports are migrated.
5. Run quality gates:

```bash
npm run lint
npm run format:check
npm run build
node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand
```

### Self-check
- [ ] No raw `req.body`/query passed to Prisma.
- [ ] List response shape is `{ data, meta }`.
- [ ] Lint/build/tests pass.

**Reference (EVIDENCE T4):**

```text
Test Suites: 3 passed, 3 total
Tests:       22 passed, 22 total
```

**Done when:** the service layer is the only persistence path and tests pass.

### Stretch
Add one more sortable field and one more filter, then add/adjust tests.

---

## Exercise 5 — Seed, reset, and error mapping proof (maps to Build/Verify)

**EVIDENCE:** T5, T6, T8, T11

### Goal
Prove the DB can be rebuilt from scratch and Prisma errors map through the existing handler.

### Steps
1. Make seed idempotent (upserts/stable IDs) and run twice:

```bash
npm run db:seed
npm run db:seed
```

2. Check migration status:

```bash
npx prisma@7 migrate status --config prisma7.config.ts
```

3. **Development DB only, with explicit confirmation:** reset and seed.

```bash
PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION='yes' npx prisma@7 migrate reset --force --config prisma7.config.ts
npm run db:seed
```

4. Verify Prisma error mapping in the existing central handler:
- `P2002` -> 409
- `P2025` -> 404
- `P2003` -> 409 (or 400 by your documented choice; be consistent)

### Self-check
- [ ] Seed can run repeatedly without duplicate-data failure.
- [ ] `migrate status` reports migrations up to date.
- [ ] Reset+seed rebuilt the local dev DB from scratch.
- [ ] P2002/P2025/P2003 map through the existing error handler (no second handler).

**Reference (EVIDENCE T5/T6/T11):**

```text
Seed complete (idempotent)
```

```text
3 migrations found in prisma/migrations
Database schema is up to date!
```

```text
Applying migration `20261125000000_init`
Applying migration `20261212092025_add_completed_at`
Applying migration `20261212092104_hand_edit_completed_at_index`
Database reset successful
```

**Done when:** your evidence includes reset + seed output and error-mapping proof.

---

## Submission checklist

- [ ] Evidence log includes real command output for versions, migrations, tests, seed, status, and reset.
- [ ] `migrate reset` + seed rebuilt local dev DB from scratch (with explicit confirmation).
- [ ] Service layer replaced in-memory store; no raw request body passed to Prisma.
- [ ] List endpoint returns `{ data, meta }` and supports filters/sort/pagination.
- [ ] P2002/P2025/P2003 map through existing central error handler.
- [ ] Prisma packages locked to v7; one-off commands used `npx prisma@7`.

## Notes from evidence (honest gaps)

- Bruno collection files were updated for v2 numeric IDs, but Bruno CLI was not executed in the captured environment (EVIDENCE Notes).
- `npm audit --audit-level=high` failed due registry DNS/network error in the environment (EVIDENCE T9), not a confirmed vulnerability finding.
