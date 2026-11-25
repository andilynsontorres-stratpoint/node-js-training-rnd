# Implement-and-test chain

The order that keeps the Task API consistent. Follow it for every Day 1 feature.

1. **Schema** — add or change a model in `prisma/schema.prisma` (or a Zod contract in
   `src/schemas/task.ts`). Decide which side owns each rule: Zod = request, Prisma = persistence.
2. **Migration** — `npm run db:migrate -- --name <change>`; never edit an applied migration.
   Regenerate with `npm run db:generate`.
3. **Contract** — write the Zod schema and derive types with `z.infer`; no duplicate interfaces.
4. **Service** — use the single Prisma client from `src/db.ts`; return typed results, never raw bodies.
5. **Route** — mount in `src/app.ts` behind `mockApiKey` and `validate`; keep handlers thin.
6. **Errors** — map new failure modes in `src/errors.ts` to the one envelope; log with pino.
7. **Test** — Supertest against the exported app: happy path, every error path, request ID,
   and no leaked stacks. Clean `test.db` between tests, in-band.
8. **Verify** — `npm run build`, `npm test`, `npm run lint`, `npm run format:check`, `npm audit`.

Day 0 stops after the scaffolding of steps 1–3 (as artifacts), 6 and 8. Steps 4–5 and live DB
tests belong to Day 1.
