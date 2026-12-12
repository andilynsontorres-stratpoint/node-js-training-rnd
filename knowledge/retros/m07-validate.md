# M07 Validate Retro

Date: 2026-12-12
Scope: M07 Prisma ORM & Migrations (Task API v2)

## Validation summary
- Quality gates passed: `npm run lint`, `npm run format:check`, `npm run build` (`tsc --noEmit`), `npm test` (3 suites, 22 tests).
- Prisma: `npx prisma@7 generate` ok; `npx prisma@7 migrate status` reports 3 migrations applied and schema up to date; seed is idempotent (ran twice).
- Central error mapping preserved in existing handler (`src/errors.ts`): P2002->409, P2025->404, P2003->409.

## Issues / backlog
- [BLOCKER for DoD evidence] `npx prisma@7 migrate reset --force --config prisma7.config.ts` was **not executed** because it irreversibly destroys DB data and requires explicit user consent. Target appears to be local dev SQLite (`task-api/dev.db`). Needs user confirmation (`yes, reset dev.db`) then rerun and append output to `output/m07-prisma-orm-migrations/EVIDENCE.md`.
- [BACKLOG] Bruno collection updated for v2 integer IDs but not executed with Bruno CLI in this environment. Run Bruno against running API to fully confirm "M05 collection still green against v2".
- [BACKLOG] `npm audit --audit-level=high` could not complete due DNS/registry network failure (`ENOTFOUND registry.npmjs.org`) in environment; rerun when network available.
- [BACKLOG] P2025 mapping is covered indirectly (service throws NotFound -> 404; Prisma P2025 also mapped) but no explicit test forces a raw Prisma P2025 through the API path. Consider adding a focused test.
- [BACKLOG] `task-api/.env` and `.env.test` exist locally (gitignored) — ensure they are never committed.

## Notes
- Hand-edited migration used for a partial SQLite index (`WHERE completedAt IS NULL`) created via `--create-only`, demonstrating safe manual SQL edit before apply.
- In-memory store removed; handlers now use Zod-validated inputs and Prisma service layer.
