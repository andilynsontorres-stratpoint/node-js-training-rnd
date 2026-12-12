# AGENTS.md — Task API Day 0 scaffold

Project-wide rules live in [`../AGENTS.md`](../AGENTS.md) and apply here without exception.

## Local golden path

1. `npm install` (exact pinned versions; `prepare: husky` installs hooks).
2. `npm run db:generate` after install and after any change to `prisma/schema.prisma`.
3. `npm run dev` starts `tsx watch src/server.ts`; `GET /health` is the only route.
4. `npm run build`, `npm run lint`, `npm run format:check`, `npm test` before every PR.

## File-level rules

- `src/app.ts`: middleware order is request ID → HTTP logging → helmet → CORS → JSON body →
  health router → 404 → central error handler. Do not add routes here in Day 0.
- `src/config.ts`: parse env once via `src/schemas/env.ts`; never read `process.env` elsewhere
  except the Prisma config and the seed script.
- `src/errors.ts`: the only place that maps errors to the shared envelope. Add new mappings here.
- `src/schemas/task.ts`: Zod contracts for Day 1. Types come from `z.infer`, never hand-written.
- `prisma/`: schema, initial migration and seed are shipped artifacts. No runtime code queries them.
- Use `.ts` specifiers in relative imports; type-only imports use `import type`.

## Do not

- Add task CRUD endpoints, services, DB reads/writes, real auth, external calls, or UI files.
- Use `console.log`, `any`, `latest`, or semver ranges.
- Edit an applied migration; create a new one instead.
