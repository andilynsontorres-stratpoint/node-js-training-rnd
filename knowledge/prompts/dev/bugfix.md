# Prompt template — bugfix (Day 1)

```text
Fix <symptom> in task-api/.

1. Reproduce with a failing Supertest test against the exported app (no port, no live services).
2. Trace the path through middleware -> route -> service -> Prisma, following AGENTS.md.
3. Fix the smallest responsible layer; keep the one error envelope and pino-only logging intact.
4. If the cause is a Prisma error code, add the mapping in src/errors.ts, not in a route.
5. Never edit an applied migration; create a new one with prisma migrate dev if the schema changes.
6. Verify: npm run build, npm test, npm run lint, npm run format:check, npm audit.
```
