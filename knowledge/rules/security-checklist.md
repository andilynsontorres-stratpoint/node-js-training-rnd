# Security checklist

- [ ] Environment parsed once at startup (`src/config.ts`) and invalid config fails fast.
- [ ] `.env`, `.env.test`, `*.db`, and the generated Prisma client are never committed;
      `.env.example` is committed with no real secrets.
- [ ] No secrets in responses or logs; pino redacts authorization and `x-api-key` headers.
- [ ] SQL injection prevented by Prisma queries or tagged-template raw queries, never concatenation.
- [ ] One error envelope everywhere; no stack traces in responses; request ID on every response.
- [ ] `helmet` security headers set; CORS origins explicitly configured, not wildcarded by default.
- [ ] Mock API key is local-only and not mounted in Day 0; real auth replaces it in Day 1.
- [ ] Dependencies pinned exactly; `npm audit` clean; Prisma stays on 7, Node on 24 LTS.
- [ ] SQLite is a local file: no pooler URL, no network database credentials.
- [ ] Rate limiting is a documented Day 1 stretch goal, not a Day 0 dependency.
