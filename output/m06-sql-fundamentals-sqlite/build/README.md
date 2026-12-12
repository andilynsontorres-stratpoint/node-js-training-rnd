# M06 — Task API schema in hand-written SQL

A `User` / `Task` / `Tag` / `task_tags` schema for the reference Task API, built and queried
with the `sqlite3` CLI before an ORM hides the SQL. This is the design M07 ports into Prisma;
the DDL here is column-for-column identical to
`task-api/prisma/migrations/20261125000000_init/migration.sql`.

Nothing in this folder talks to the Express app, and nothing here is imported by it. It is a
database you can rebuild, inspect and query on its own.

## Run it

```sh
./db/00-rebuild.sh            # create data/task-api.db from schema + seed, verify FKs
./scripts/run-all.sh          # run all 22 exercises + the transaction, diff against .expected
sqlite3 data/task-api.db      # poke at it by hand
```

Requirements: `sqlite3` (3.30 or newer for `NULLS LAST`), Node.js 24 for the two injection
scripts (`node:sqlite` is built in — there is nothing to `npm install`). Verified on
`sqlite3` 3.54.0 and Node v24.22.3.

The `.expected` files were recorded with that `sqlite3` 3.54.0. `EXPLAIN QUERY PLAN` output
format changed in newer SQLite releases, so `q21` is the one file that can legitimately differ
on another version — re-record with `./scripts/run-all.sh --record` instead of hand-editing it,
and check `sqlite3 --version` first so you know which side moved.

`data/` is git-ignored: the database is a build artifact, rebuilt from `db/*.sql` in under a
second.

## Layout

| Path                                        | What it is                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| `db/01-schema.sql`                          | The DDL: four tables, constraints, foreign keys, six indexes                   |
| `db/02-seed.sql`                            | Deterministic seed — 6 users, 24 tasks, 7 tags, 32 assignments                 |
| `db/00-rebuild.sh`                          | Delete, create, seed, `PRAGMA foreign_key_check`, report row counts            |
| `queries/`                                  | 22 graded exercises + expected output, indexed in `queries/README.md`          |
| `transactions/01-transfer-and-rollback.sql` | `BEGIN` / `ROLLBACK` / `COMMIT` with witnesses                                 |
| `injection/`                                | The vulnerable query, the parameterised fix, and the payloads — see its README |
| `examples/constraints-demo.sql`             | Every constraint, broken on purpose, with the real errors                      |
| `scripts/run-all.sh`                        | The gate: rebuild, run everything, diff, exit non-zero on mismatch             |

## The model

```mermaid
erDiagram
    User ||--o{ Task : "owns"
    Task ||--o{ task_tags : "carries"
    Tag  ||--o{ task_tags : "labels"

    User {
        INTEGER  id        PK
        TEXT     email     UK
        TEXT     name
        DATETIME createdAt
    }

    Task {
        INTEGER  id          PK
        TEXT     title
        TEXT     description
        TEXT     status
        DATETIME dueDate
        INTEGER  priority
        INTEGER  userId      FK
        DATETIME createdAt
        DATETIME updatedAt
    }

    Tag {
        INTEGER id   PK
        TEXT    name UK
    }

    task_tags {
        INTEGER  task_id    PK, FK
        INTEGER  tag_id     PK, FK
        DATETIME assignedAt
    }
```

`User` 1:N `Task`: one owner, many tasks, enforced by `Task.userId NOT NULL` and a foreign key
with `ON DELETE CASCADE`. `Task` M:N `Tag`: a task carries many tags, a tag labels many tasks,
and neither table holds a column about the other. `task_tags` holds the pairs, with a composite
primary key on `(task_id, tag_id)` so the same tag cannot be attached to the same task twice —
the data rule is in the schema, not in application code that might forget it.

The ERD names the tables as the model does. In SQL every identifier is quoted (`"User"`,
`"task_tags"`) because `Task` and `User` are close enough to keywords to be worth the habit,
and quoting keeps the names case-exact across platforms.

## Indexes, and why each one exists

| Index                     | Serves                                                                         |
| ------------------------- | ------------------------------------------------------------------------------ |
| `User_email_key` (unique) | Login and lookup by email — and it makes a duplicate account impossible        |
| `Tag_name_key` (unique)   | Lookup by name; stops `backend` and `Backend` becoming two tags                |
| `Task_userId_idx`         | "My tasks" — the filter every task page starts with                            |
| `Task_status_idx`         | "All todo tasks" — the status filter on the list endpoint                      |
| `Task_userId_status_idx`  | "My todo tasks" — the list endpoint's default shape, both columns in one index |
| `task_tags_tag_id_idx`    | "Which tasks use this tag" — the composite PK already covers `task_id`         |

`q21` shows the difference rather than asserting it: the same filter on a 500-row table plans
as `SCAN perf_task` before the index and `SEARCH perf_task USING INDEX ... (status=? AND
userId=?)` after it, and `NOT INDEXED` puts it back to `SCAN` as a control. The real `Task`
table plans as `SEARCH ... USING INDEX Task_userId_status_idx`, so the index the seed declares
is the one the planner actually uses. The plan output is in
`queries/q21-index-explain-query-plan.expected`.

## SQL-injection demo

`injection/vulnerable.mjs` interpolates the email into the SQL text and returns all six users
for the payload `' OR '1'='1`. `injection/safe.mjs` runs the identical payload as a bound
parameter and returns nothing. Both scripts print the statement they executed and exit
non-zero if the outcome is not what that script is meant to prove. The payloads, the statements
and the explanation are in `injection/README.md`.

## Notes that will bite you

**`PRAGMA foreign_keys` is per connection and defaults to OFF.** `ON DELETE CASCADE` is stored
in the schema but only _acts_ when the connection asking for the delete has the switch on. A
cascade that "works" in one script and not another is usually this. `00-rebuild.sh` and
`run-all.sh` set it; anything you write by hand must set it too.

**`Task.updatedAt` has no database default.** `createdAt` defaults to `CURRENT_TIMESTAMP`, but
`updatedAt` is `NOT NULL` with no default because Prisma's `@updatedAt` writes it in
application code. A raw `INSERT` that omits it fails with
`NOT NULL constraint failed: Task.updatedAt`.

**`status` has no `CHECK` constraint.** The allowed values live in Zod
(`task-api/src/schemas/task.ts`), and the schema here matches the Prisma migration that
deliberately leaves the column unconstrained. `examples/constraints-demo.sql` shows what a
`CHECK` would have done, on a scratch table, so the parity holds.

**`OFFSET` pagination drifts.** Rows inserted between page loads shift every later page, and
the database still walks the rows it skips. `q05` and `q06` are the same page fetched both
ways; `q06` stays correct because it asks for rows after an id instead of counting past them.

**Text dates order correctly only in a fixed-width format.** The seed uses
`YYYY-MM-DD HH:MM:SS` everywhere (`'2026-03-15 00:00:00'`, never `'2026-3-15'`), which is what
makes `q02`'s `<` comparison work.
