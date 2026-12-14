# Jest ESM test DB isolation (dotenv order hazard)

## Problem
Integration tests that should use a dedicated SQLite test DB silently run against `dev.db` when:

- `src/config.ts` imports `dotenv/config` at module load (so `.env` populates `process.env.DATABASE_URL= file:./dev.db`), and
- a test helper sets `process.env.DATABASE_URL ??= "file:./test.db"` (default-only) after imports.

Because dotenv already set the value, the `??=` default never applies and the suite touches the dev database.

## Fix (this project)
1. **Jest `setupFiles`** (`tests/setup-env.ts`) forces `DATABASE_URL=file:./test.db` (and `NODE_ENV=test`, `LOG_LEVEL=error`) before test modules import app/config.
2. **`globalSetup`** (`tests/global-setup.ts`) deletes stale `test.db*` files and runs `prisma migrate deploy --config prisma7.config.ts` with `DATABASE_URL=file:./test.db`.
3. **Per-test reset** (`tests/helpers/db.ts`) deletes rows in FK-safe order (`taskTag -> task -> tag -> user`) and reseeds required baseline rows; run with `--runInBand` (SQLite single writer).

## Verification
- Confirm resolved config points at `test.db` during tests.
- Run suite and `--randomize`; no order dependence, no dev.db mutations.
- Evidence: `output/m09-integration-testing/EVIDENCE.md` (T0 shows leak, T1/T2 show fix).
