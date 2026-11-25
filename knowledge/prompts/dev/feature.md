# Prompt template — feature (Day 1)

Read `AGENTS.md`, `knowledge/rules/coding-standards.md` and the architecture document before editing.

```text
Implement <feature> in task-api/ for the Day 1 Task API.

Constraints:
- Express 5, TypeScript 7 strict, ESM with .ts specifiers, Zod 4 at every input boundary.
- Derive input types with z.infer. Raw req.body never reaches a service or Prisma.
- Errors go through src/errors.ts to the one JSON envelope; no stack traces in responses.
- Prisma 7 client from src/db.ts only; parameterized queries, no string concatenation.
- pino logging only; no console.log. Add or update tests with Supertest against the exported app.
- Do not add external services, real auth providers, or UI code.

Deliver:
1. Zod schema + inferred types
2. Service function (if persistence is needed) using the Prisma singleton
3. Route mounted in src/app.ts behind mockApiKey and validate
4. Error mappings in src/errors.ts where relevant
5. Integration tests for happy path, validation, 404 and conflict paths
6. Updated Bruno collection entry

Run: npm run db:generate (if schema changed), npm run build, npm test, npm run lint, npm audit.
```
