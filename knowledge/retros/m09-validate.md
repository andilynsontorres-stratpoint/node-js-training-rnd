# M09 Validate Retro — Integration Testing (Task API v4)

Date: 2026-12-14
Branch/head at validation: `main @ b37e462` (working tree dirty; no commit)

## What passed

- 40 integration tests across 6 suites (health, middleware, tasks, tasks-extra, tasks-complete, validation) — exceeds 25+.
- Real exported app (`createApp()` via `tests/helpers/app.ts`) + real SQLite `test.db`; no Prisma mocking.
- `globalSetup` deletes stale test DB files and runs `prisma migrate deploy --config prisma7.config.ts` against `file:./test.db`.
- `setupFiles` forces `DATABASE_URL=file:./test.db` before module imports, fixing the baseline bug where dotenv loaded `.env` (`dev.db`) before the old helper default.
- FK-safe reset in `beforeEach` (`taskTag -> task -> tag -> user`) + `--runInBand`; suite passes with `--randomize`.
- `PATCH /api/v1/tasks/:id/complete` added test-first (red: 4 failing 404s, green after service/handler/route). Reuses `updateTask` transition logic for `completedAt`.
- Coverage (enforced): routes 100/100/100/100, handlers 100/100/100/100, services 100/95.23/100/100 (statements/branches/functions/lines).
- Local gates: `npm run lint`, `npm run format:check`, `npm run build` (`tsc --noEmit`), `npm test`, `npm run test:coverage`, `npm run test:randomize` all pass on Node v24.22.3.

## Issues

### [BLOCKER - external] Green CI on a PR not evidenced
- Acceptance criterion requires "Green CI on a pull request". CI workflow was updated locally, but no commit/push/PR was created (repo rule: no commit without explicit `/commit`).
- Fix: after `/commit` and push, open PR and confirm Actions run is green; then the README badge will reflect real status.

### [BACKLOG] P2002 conflict only asserted via direct Prisma path
- Task API has no HTTP route that can naturally trigger a unique-constraint violation; the suite asserts P2002->409 via Prisma + central mapping. Acceptable for current API surface; revisit if a unique user-facing field is added.

### [BACKLOG] `tests/helpers/factories.ts` is minimal/underused
- Factories exist but most tests still inline payloads. Low risk; refactor opportunistically when adding M10 tests.

### [BACKLOG] Global setup warning noise
- Jest prints "ExperimentalWarning: VM Modules..." and Prisma migration logs during tests; harmless but noisy. Consider a quieter reporter or documented expectation.

## Pattern discovered

- **Test env must win over dotenv.** A test helper that sets `process.env.DATABASE_URL ??= "file:./test.db"` is insufficient when `src/config.ts` imports `dotenv/config` at module load: dotenv populates from `.env` first, so tests silently use `dev.db`. Fix by forcing test env in Jest `setupFiles` (runs before test modules) and by making globalSetup set the same value before `prisma migrate deploy`.
