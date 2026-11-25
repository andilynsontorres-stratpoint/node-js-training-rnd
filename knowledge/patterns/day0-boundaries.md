# Day 0 / Day 1 boundary

## Shipped in Day 0

- Exact-pinned manifests and lock file; Node 24 `.nvmrc`; lint, format, hooks, commitlint, CI.
- `config.ts` with Zod env validation and fail-fast; pino logger with redaction.
- Central error handler with the one JSON envelope; request ID; mock API-key guard (unmounted).
- Zod task contracts and inferred types as Day 1 interfaces.
- Health endpoint only; no business logic, no DB calls, no external services.
- Prisma schema, hand-written initial migration, idempotent seed — infrastructure artifacts.
- Supertest tests for health/error/auth; Bruno health collection; AGENTS.md and knowledge rules.

## Deferred to Day 1

Real auth provider (replaces the mock API key), task CRUD routes and services, live database
queries and mutations, external integrations, and real database integration tests with `test.db`.

## Not applicable to this project

Figma tokens, Tailwind/CSS shell, UI components, responsive layouts, iconography, Next.js-specific
proxy/tsconfig rules, and connection pooling (SQLite is a local file). See `knowledge/rules/ui-scope.md`.

## Known deferred risks recorded during Day 0

- `npm audit` reports 18 moderate, dev-only advisories in Jest 30's glob/minimatch toolchain.
  The only offered fix is a breaking downgrade to Jest 29 (violates A2). The three high advisories
  from `effect@3.20.0` were fixed with an exact `effect@3.22.5` override; see
  `knowledge/patterns/toolchain-constraints.md`. Re-check patches before Day 1.
- TypeScript is gated by `tsc --noEmit`; typescript-eslint cannot be used with TS 7 (peer range
  `>=4.8.4 <6.1.0`). ESLint therefore covers JS config files only.
- The repository runs Node 26 in this environment; `.nvmrc` and `engines` still pin Node 24 LTS
  per the architecture document.
- Blast-radius graph checks were unavailable (no `graphify-out/graph.json` or
  `.codegraph/codegraph.db`); full evidence and backlog are in `knowledge/retros/day0-validate.md`.
