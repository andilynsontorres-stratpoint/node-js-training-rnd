# Task API — Day 0 scaffold

[![CI](https://github.com/andilynsontorres-stratpoint/node-js-training-rnd/actions/workflows/ci.yml/badge.svg)](https://github.com/andilynsontorres-stratpoint/node-js-training-rnd/actions/workflows/ci.yml)

Production-grade starting point for the reference Task API described in
`docs/arch-docs/Node.js Developer Training Program — Solution Design.md`. It ships structure and
standards only: no business logic, no live database access, no external services, and no UI.

## Requirements

- Node.js 24 LTS (see `.nvmrc`; use nvm, fnm, Volta or equivalent)
- npm (ships with Node)
- Build tools for the native `better-sqlite3` module (Xcode command-line tools on macOS,
  build-essential on Linux, VS build tools on Windows)

No credentials, accounts, or running services are needed.

## Setup

```bash
cd task-api
npm install
npm run db:generate
cp .env.example .env   # optional; every variable has a safe local default
npm run dev
```

Then open <http://localhost:3000/health> → `{"status":"ok","uptimeSeconds":...}`.

## Scripts

| Script                     | Command purpose                                             |
| -------------------------- | ----------------------------------------------------------- |
| `dev`                      | `tsx watch src/server.ts`                                   |
| `start`                    | `tsx src/server.ts`                                         |
| `build`                    | `tsc --noEmit` (the stack-adapted build gate; no emit step) |
| `typecheck`                | `tsc --noEmit`                                              |
| `lint`                     | ESLint on JS config files                                   |
| `format` / `format:check`  | Prettier write / check                                      |
| `test`                     | Jest 30 + Supertest, ESM mode, in-band                      |
| `db:generate`              | Prisma 7 client generation (rerun after schema changes)     |
| `db:migrate` / `db:deploy` | Local migration development / CI deployment                 |
| `db:seed`                  | Idempotent local seed data                                  |

## What is here

| Path                                                  | Purpose                                                                           |
| ----------------------------------------------------- | --------------------------------------------------------------------------------- |
| `src/app.ts` / `src/server.ts`                        | App construction (no `listen`) / listener with `SIGTERM` shutdown                 |
| `src/config.ts`, `src/schemas/env.ts`                 | Zod-validated environment, fail fast                                              |
| `src/logger.ts`                                       | pino structured logger, secret redaction                                          |
| `src/errors.ts`                                       | `AppError` hierarchy and one JSON error envelope                                  |
| `src/middleware/`                                     | Request ID, HTTP logging, mock API-key guard, Zod validate, central error handler |
| `src/routes/health.ts`                                | The only Day 0 endpoint; no DB call                                               |
| `src/schemas/task.ts`                                 | Zod contracts and inferred types for Day 1                                        |
| `src/db.ts`                                           | Single Prisma client with SQLite driver adapter (unused by Day 0 routes)          |
| `prisma/`                                             | Schema, initial migration, idempotent seed                                        |
| `tests/`                                              | Health and middleware tests via Supertest                                         |
| `bruno/`                                              | Committed manual API collection (health request)                                  |
| `.husky/`, `.lintstagedrc.json`, `.commitlintrc.json` | Pre-commit quality gates                                                          |

## Deliberately absent (Day 1)

Task CRUD routes and services, live database queries, real auth provider, external integrations,
and any front end or design tokens. The mock API-key middleware is implemented and tested but not
mounted: there are no protected routes yet. SQLite has no pooler URL, so connection pooling is not
applicable.

TypeScript is checked by `tsc --noEmit`, not by typescript-eslint: the latest stable
typescript-eslint peer-requires TypeScript <6.1 while this stack pins TypeScript 7.
