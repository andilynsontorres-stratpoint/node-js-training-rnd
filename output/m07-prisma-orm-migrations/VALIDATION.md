# M07 Self-Paced Work — Validation

Stage 6 of the Build-to-Teach cycle. I copied the M07 build into `output/m07-prisma-orm-migrations/self-paced-work/` (no imports from `task-api/` source at runtime; it uses its own `src/`, `prisma/`, `tests/`) and ran the material commands from `self-paced-learning.md` there. The folder was given its own `.env`/`.env.test` and a symlinked `node_modules` pointing to `../../../task-api/node_modules` to avoid reinstalling dependencies in this environment.

**Environment**

```text
$ node -v
v26.13.0

$ npx prisma@7 --version
prisma               : 7.10.1
@prisma/client       : 7.10.1
Operating System     : darwin
Architecture         : arm64
Node.js              : v26.13.0
TypeScript           : 7.0.2
...
Schema Engine        : schema-engine-cli d1b3f377ca835d73fd50954a5e22128b9ebdd6b8 (...)
Default Engines Hash : d1b3f377ca835d73fd50954a5e22128b9ebdd6b8
```

Note: repo/tooling is pinned to Node 24 (`.nvmrc` / engines), but this validation run used the available Node `v26.13.0`. Commands still passed.

## Exercise 1 — Confirm Prisma 7 baseline

```text
$ node -v
v26.13.0

$ npx prisma@7 --version
prisma               : 7.10.1
@prisma/client       : 7.10.1
...
```

PASS — Prisma 7 pinned and `npx prisma@7` used.

## Exercise 2/3 evidence context — migrations present

`prisma/migrations/` contains:
- `20261125000000_init`
- `20261212092025_add_completed_at`
- `20261212092104_hand_edit_completed_at_index` (hand-edited partial index SQL)

```text
$ npx prisma@7 generate --config prisma7.config.ts
Loaded Prisma config from prisma7.config.ts.
Prisma schema loaded from prisma/schema.prisma.
✔ Generated Prisma Client (7.10.1) to ./src/generated/prisma in 25ms
```

## DB setup for self-paced-work (material command equivalent)

The fresh copy had no local `dev.db`, so I applied committed migrations (safe, non-destructive) before seed/tests:

```text
$ DATABASE_URL='file:./dev.db' npx prisma@7 migrate deploy --config prisma7.config.ts
SQLite database dev.db created at file:./dev.db

3 migrations found in prisma/migrations

Applying migration `20261125000000_init`
Applying migration `20261212092025_add_completed_at`
Applying migration `20261212092104_hand_edit_completed_at_index`

...
All migrations have been successfully applied.
```

## Exercise 4 — Service layer / quality gates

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

$ node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand
Test Suites: 3 passed, 3 total
Tests:       22 passed, 22 total
Snapshots:   0 total
Time:        1.434 s
Ran all test suites.
(exit 0)
```

PASS.

## Exercise 5 — Seed, status, reset, seed

```text
$ npm run db:seed
> task-api-scaffold@0.1.0 db:seed
> tsx prisma/seed.ts
Seed complete (idempotent)
(exit 0)

$ npm run db:seed
> task-api-scaffold@0.1.0 db:seed
> tsx prisma/seed.ts
Seed complete (idempotent)
(exit 0)

$ npx prisma@7 migrate status --config prisma7.config.ts
Loaded Prisma config from prisma7.config.ts.
Prisma schema loaded from prisma/schema.prisma.
Datasource "db": SQLite database "dev.db" at "file:./dev.db"

3 migrations found in prisma/migrations

Database schema is up to date!
(exit 0)
```

Reset (destructive; local dev SQLite `dev.db` in self-paced-work; explicit consent given by user in session: "yes"):

```text
$ PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION='yes' npx prisma@7 migrate reset --force --config prisma7.config.ts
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
(exit 0)

$ npm run db:seed
> task-api-scaffold@0.1.0 db:seed
> tsx prisma/seed.ts
Seed complete (idempotent)
(exit 0)
```

PASS.

## Gaps / notes

- `npm install` was **not** run in `self-paced-work/` (would require network/registry access). Instead `node_modules` was symlinked to the existing `task-api/node_modules` and Prisma client was generated locally. This is an environment workaround; the material should still instruct `npm install`.
- Used Node `v26.13.0` (available) rather than repo-pinned Node 24. All listed commands passed.
- Bruno CLI was not executed (same gap as module evidence). Automated route tests passed.
- `npm audit --audit-level=high` was not rerun here (known environment DNS limitation noted in module evidence).
- Reset was executed only against local dev `self-paced-work/dev.db` after explicit user consent.

## Result

**PASS** — All material commands that were runnable in this environment were executed in `self-paced-work/` with passing results (Prisma 7 baseline, generate, migrate deploy/status/reset, seed twice, lint, format:check, build, tests).

## Exercise 2/3 migration-creation commands

Not re-run in `self-paced-work/` because this folder is a copy of the already-built M07 solution and the three migrations already exist/applied (`20261125000000_init`, `20261212092025_add_completed_at`, `20261212092104_hand_edit_completed_at_index`). Re-running `migrate dev --create-only` / `migrate dev` would create duplicate migrations rather than validate the existing material. The existing migration SQL was inspected and `migrate deploy`/`migrate reset` confirmed all three migrations apply cleanly.
