# M05 Validate Retro

## Scope
- Module: M05 Express Task API v1 (in-memory `/api/v1/tasks`)
- Validation run: 2026-12-10

## Backlog
- [BACKLOG] Add a small Bruno run note/script in docs if the team standardizes on Bruno CLI; collection assertions were authored but not executed via Bruno in this environment (Supertest covers the same paths).
- [BACKLOG] Remove or use unused helper functions in `task-api/src/validation/task.validation.ts` (`parseTitle`, `parseStatus`) if they remain unused after M08 refactor.
- [BACKLOG] Consider a consistent list/create response envelope decision for M07+ (currently list returns `{ data: Task[] }`, single-resource endpoints return `Task`). Keep stable once clients depend on it.
- [BACKLOG] M05 process DoD item "v1 merged by pull request" is not satisfied in this workspace session (no commit/PR requested/performed).

## Notes
- First `npm test` run exposed a validation-detail aggregation bug (unknown-field check returned early). Fixed to collect unknown-field + field errors together; tests reran green.
