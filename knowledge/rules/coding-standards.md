# Coding standards — Node.js Developer Training

Source of truth: `docs/arch-docs/Node.js Developer Training Program — Solution Design.md`.
All code in `task-api/` must follow these rules.

## TypeScript

- Strict mode, `tsc --noEmit`, zero errors. ESM with real `.ts` import specifiers
  (`allowImportingTsExtensions`, decision P2). Type-only imports use `import type`.
- Derive handler input types from Zod with `z.infer`; never hand-write a second interface for the
  same contract. `unknown` over `any`.
- `app.ts` exports the Express app and never calls `listen`; `server.ts` listens and closes
  gracefully on `SIGTERM`.

## Validation and data

- Zod owns every untrusted boundary: body, params, query, and environment. Fail with 400 and
  field-level `details`. Raw `req.body` never reaches Prisma.
- Prisma 7 owns persistence: one client with the SQLite driver adapter in `db.ts`; generated client
  is git-ignored and regenerated after every schema change.
- Errors from Prisma map centrally: P2002 → 409, P2025 → 404, P2003 → 409/400.
- SQL is parameterized; never concatenate user input into a query.
- Never edit an applied migration. Use `prisma migrate dev --name`, then `migrate deploy` in CI.

## Errors and logging

- One envelope: `{ error: { code, message, details?, requestId } }`; `details` only for validation.
- All errors reach the central handler. No stack traces in responses, in any environment.
- pino only. Include `requestId` in logs; redact authorization and API keys.
- Request ID middleware accepts a safe inbound header or generates a UUID and echoes it.

## Testing

- Jest 30 + `@swc/jest` in ESM mode; Supertest calls the exported app, so no port is needed.
- `--runInBand`: SQLite allows a single writer. A real `test.db` and `migrate deploy` in global setup
  are the Day 1 pattern; Day 0 tests make no database calls.
- Assert status, envelope shape, and headers. Mock only at boundaries.

## Tooling and quality gates

- Exact pinned versions, no `latest`, no ranges. Prisma is always 7.
- `npm run lint`, `npm run format:check`, `npm run build`, `npm test`, `npm audit` must pass.
- ESLint covers JS config files; TypeScript is gated by `tsc` (typescript-eslint cannot be used
  with TypeScript 7 because of its peer range).
- Pre-commit: husky + lint-staged + commitlint. Conventional Commits only. CI sets `HUSKY=0`.
