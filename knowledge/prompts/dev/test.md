# Prompt template — integration test (Day 1)

```text
Add Supertest coverage for <endpoint or middleware> in task-api/tests/.

- Call the app exported by src/app.ts; never start a listening server or use a fixed port.
- Cover: happy path, validation 400 with details, 404, 401/409 where applicable, malformed JSON,
  and the standard error envelope including requestId.
- Use a separate test.db via .env.test, prisma migrate deploy in globalSetup, and clean tables
  in beforeEach in foreign-key-safe order. --runInBand because SQLite has one writer.
- Mock only at external boundaries; never mock the app or Prisma itself.
- Check that no stack trace appears in any response body.
```
