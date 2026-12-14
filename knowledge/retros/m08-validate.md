# M08 Validate Retro

Date: 2026-12-14
Scope: M08 Zod Validation & Type Inference (Task API v3)

## Validation summary

- Quality gates passed: `npm run lint`, `npm run format:check`, `npm run build` (`tsc --noEmit`), `npm test` (4 suites, 29 tests; 22 before M08).
- Acceptance criteria verified: strict create/update/list-query/params schemas; typed `validate({ body, params, query })`; Express 5 read-only `req.query` handled with `req.valid`; `ZodError` mapped into the fixed M05 details array; env validation exits 1 on bad input; no hand-written request checks remain; handler inputs stay tied to `z.infer`; invalid input never reaches Prisma.
- Live probes (`supertest`, no DB writes for rejections): unknown body key → 400 `(root)`; invalid status → 400 `status`; `pageSize=101` → 400 `pageSize`; invalid `:id` plus empty PATCH body → both `id` and `(root)` in one response; JSON array body → 400 `VALIDATION_ERROR`.
- Graph check: `graphify query` + `explain` show no consumers outside `task-api/`. `validate.ts` degree rose 7→14 (handlers, routes, tests) and `schemas/task.ts` 15→29. The schema file moved into the `tasks.service.ts` community because of its type-only Prisma import — expected from the plan's `satisfies`/key-alignment step, not an unplanned boundary crossing.

## Issues / backlog

- [BACKLOG] `npm audit` reports 19 advisories, including 1 critical transitive `cross-spawn` (Windows argument injection) under Jest's dev toolchain. The only offered fix is a breaking downgrade (`jest@30.4.2`), which conflicts with the exactly pinned manifest. Pre-existing; `package-lock.json` was not touched by M08. Re-check when the Jest toolchain can be upgraded.
- [BACKLOG] `dueDate` and `priority` cannot be cleared through PATCH: the service handles `null`, but the Zod schemas reject `null` (`dueDate must be an ISO 8601 date-time`). Clearing a nullable field needs an explicit contract decision in a later module.
- [BACKLOG] `toFieldDetails` uses `z.flattenError`, which collapses nested object/array issues to their top-level key. Correct for today's flat schemas; revisit if a nested request schema is added.
- [BACKLOG] Response shaping parses Prisma rows with `taskResponseSchema`, so a status value outside `todo|in_progress|done` in the database becomes a 500. SQLite has no enum constraint; this is a data-integrity guard, not a bug, but worth a DB constraint or repair note in M09/M10.
- [BACKLOG] Bruno collection updated but not executed (CLI not installed here); the same contract is covered by Supertest. Same limitation as M07.
- [BACKLOG] `tests/validation.test.ts` does not disconnect Prisma or delete `test.db`; it passed under `--runInBand` but the suite leaves the test database populated.
- [PROCESS] "v3 merged by PR" is not satisfied yet: no commit or PR was created because the workflow requires an explicit `/commit`.

## Notes

- `z.strictObject(...).extend(...)` and `.partial()` keep rejecting unknown keys in Zod 4.6.7 (verified directly, then locked with tests). Strictness therefore survives schema composition.
- Unknown request fields now return 400 instead of being silently stripped. This is the intended v3 contract (the M05 validation fixtures already sent `extra: true` and expected 400), but it is a client-visible change for the write-up.
- Body validation happens in the middleware; handlers read `req.valid` only, so raw `req.body` never reaches a service or Prisma. `grep -rn "req.body" src/` finds only a comment.
- The M07 snapshot in `output/m07-prisma-orm-migrations/self-paced-work/` now diverges from `task-api/` on purpose; it is a frozen historical artifact.
