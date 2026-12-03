# AGENTS.md — Node.js Developer Training (Build-to-Teach)

## Project

This repository holds the Build-to-Teach Node.js training program (stages M01–M10) plus a
Day 0 production scaffold for the reference **Task API** in `task-api/`. The scaffold is
infrastructure and standards, not a finished application: no business logic, no live database
queries, no external services, and no front end.

## Stack

Node.js 24 LTS (`.nvmrc`), Express 5, TypeScript 7, Prisma 7 on SQLite with
`@prisma/adapter-better-sqlite3`, Zod 4, pino, Jest 30 + `@swc/jest`, Supertest 7, ESLint 10,
Prettier, husky + lint-staged + commitlint. All versions are pinned exactly in
`task-api/package.json`. No Docker, no paid tools, no credentials required to install, build, or
run.

## Layout

| Path | Purpose |
| --- | --- |
| `modules/` | Training stage briefs, task lists and write-up templates — do not edit briefs |
| `docs/arch-docs/`, `docs/prd/` | Authoritative architecture and product documents |
| `task-api/` | Day 0 Task API scaffold (see `task-api/README.md`) |
| `knowledge/` | Shared rules, prompts, patterns and retros |
| `output/` | Completed module builds, write-ups, teaching material and validation evidence |
| `.github/workflows/ci.yml` | CI for the scaffold (lint, format, typecheck, test, migrate) |

## Backend coding standards

- ESM everywhere (`"type": "module"`), real `.ts` import specifiers with `allowImportingTsExtensions`.
- Strict TypeScript. `tsc --noEmit` is the authoritative type gate; no emitted build exists.
- Zod is the request contract; Prisma types are the persistence contract. Never pass raw `req.body`
  to a service or to Prisma. Derive handler input types with `z.infer`.
- `app.ts` builds and exports the Express app and never calls `listen`; `server.ts` listens and
  shuts down gracefully on `SIGTERM`.
- Every error flows to one central handler and one JSON envelope:
  `{ error: { code, message, details?, requestId } }`. `details` only for validation errors.
- Preserve Prisma 7 error mapping: P2002 → 409, P2025 → 404, P2003 → 409/400.
- Use pino for logging. No `console.log` in application code. Never include stacks in responses.
- `db.ts` owns the single `PrismaClient` with its driver adapter. Day 0 routes do not import it.
- No business logic, no API endpoints beyond `/health`, no credential checks, no external calls.

## Security rules

- Validate environment variables once at startup in `config.ts` and fail fast.
- Never commit `.env`, `.env.test`, `*.db`, or the generated Prisma client. Commit `.env.example`.
- Parameterized SQL only (`$queryRaw` tagged templates or Prisma queries); no string concatenation.
- Suppress stack traces in responses, redact secrets in logs, set security headers with `helmet`,
  configure `CORS_ORIGIN` explicitly, and validate inbound request IDs.
- Rate limiting (`express-rate-limit`) is a stretch goal, not a Day 0 dependency.
- SQLite has no pooler URL; connection pooling is not applicable to this stack.

## Git conventions

- Conventional Commits; feature branches; pull requests with review; no direct pushes to `main`.
- Pre-commit runs `npx lint-staged` (ESLint on JS, Prettier on all staged text files).
- CI sets `HUSKY=0`. Prisma is always installed and invoked as version 7.

## Quality gates

Run from `task-api/`: `npm run lint`, `npm run format:check`, `npm run build`, `npm test`,
`npm audit`. All must pass before a PR is merged. `npm run db:generate` must be rerun after any
schema change.

## Module workflow (Build-to-Teach)

Follow `knowledge/rules/build-to-teach-workflow.md`. The order is: evaluate → plan → apply (capturing
real command output as each task finishes) → validate → write the teaching artifacts → verify the
material in a fresh folder → commit. Teaching material is a derivative of the working build, so never
write the write-up or self-paced material before the build exists, and never commit unless asked.

## Day 0 / Day 1 boundary

Shipped now: config, logging, errors, request ID, mock API-key guard (unmounted), Zod schemas,
health endpoint, Prisma schema + initial migration + idempotent seed, tests, Bruno collection, CI,
hooks, docs. Deliberately deferred: real auth, task CRUD routes/services, live DB queries, external
services, and all UI/design tokens (there is no Figma export and no front end in scope).
