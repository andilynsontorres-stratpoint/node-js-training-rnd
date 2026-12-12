# M06 Write-Up — SQL Fundamentals with SQLite

> Source constraint: this write-up is based only on
> `output/m06-sql-fundamentals-sqlite/EVIDENCE.md`. Every number below cites the evidence block it
> came from (T1–T13). Where an exercise's own recorded output is the point, the file is named
> explicitly; those files were recorded in T5 and re-verified in T6.

## What I built

A hand-written SQLite database for the Task API — schema, seed and queries — with no ORM and no
Node dependency for the SQL itself.

**Schema and seed** (`build/db/`, evidence T1–T4)

- `01-schema.sql` — four tables: `User`, `Task`, `Tag`, and the `task_tags` junction. 18 columns,
  3 foreign keys, 6 indexes, one composite primary key.
- `02-seed.sql` — fixed-literal seed: 6 users, 24 tasks, 7 tags, 32 tag assignments (T1).
- `00-rebuild.sh` — deletes the database file, applies schema then seed, runs
  `PRAGMA foreign_key_check`, and prints row counts. Running it twice produces identical counts
  (T1, T2).

**Queries** (`build/queries/`)

- 22 graded exercises, `q01`–`q22`, each a standalone `.sql` file with its prompt, category and a
  note on why the query is shaped the way it is (T5).
- A `.expected` file beside each one holding the verbatim output of a real run.
- `build/scripts/run-all.sh` — rebuilds the database, runs every file, diffs against `.expected`,
  exits non-zero on any mismatch. `--record` rewrites the expected files.

**Transaction** (`build/transactions/`, evidence T8)

- One file with `BEGIN` / `ROLLBACK`, `BEGIN` / `COMMIT`, and a cascade delete, each step printing
  a witness count so the claim is checked rather than asserted.

**Injection demo** (`build/injection/`, evidence T9, T10)

- `payloads.json`, `vulnerable.mjs` (string interpolation) and `safe.mjs` (bound parameters), both
  on Node 24's built-in `node:sqlite`. No `npm install`, no `sqlite3` npm package.

**Constraints demo** (`build/examples/constraints-demo.sql`, evidence T11)

- Every constraint broken on purpose, with the real SQLite error text.

**ERD** (`build/README.md`, evidence T13)

- A Mermaid `erDiagram` checked mechanically against the built database: 4 entities, 18 columns,
  every PK and FK marker agrees.

## Why it's built this way (key decisions)

**The junction table carries no knowledge of tasks or tags.** `task_tags` holds only the pair
(`task_id`, `tag_id`) and when it was assigned (T3). Nothing in `Task` mentions a tag and nothing in
`Tag` mentions a task, so adding a tag to a task never edits either table — it inserts one row. The
composite primary key over both columns (`pk=1` on `task_id`, `pk=2` on `tag_id`, T3) makes the same
tag on the same task impossible at the schema level, not in application code that might forget. Both
foreign keys are `ON DELETE CASCADE` (T4), so deleting a task takes its assignments with it instead
of leaving rows pointing at an id that no longer exists.

**Indexes are declared for the queries the Task API actually runs.** Six exist (T4): unique
`User_email_key` and `Tag_name_key`; `Task_userId_idx` for "my tasks"; `Task_status_idx` for "all
todo tasks"; `Task_userId_status_idx` for the list endpoint's default shape; and
`task_tags_tag_id_idx` because the composite primary key already covers `task_id` and the reverse
lookup ("which tasks use this tag") has no index otherwise. `q21` shows the effect rather than
asserting it: on a scratch table the same filter plans as `SCAN perf_task` before the index and
`SEARCH perf_task USING INDEX ... (status=? AND userId=?)` after it, and the real `Task` table plans
as `SEARCH ... USING INDEX Task_userId_status_idx` (T7).

**The seed is fixed and deterministic on purpose.** Every timestamp is a literal in
`YYYY-MM-DD HH:MM:SS` form, so two rebuilds report identical counts (T1, T2). That is the property
the `.expected` files depend on: if the seed drifted, the gate would fail for a reason unrelated to
the query under test. It is also why the transaction file undoes its own committed insert — the file
has to leave the database exactly as it found it to be replayable (T8).

**Table names mirror the Prisma migration exactly.** The brief says `users`/`tasks`/`tags`; this
schema uses `User`/`Task`/`Tag` plus `task_tags`. That is a deliberate deviation, approved before the
build, and the reason is measurable: the structural dump — columns, foreign keys, indexes — diffed
against `task-api/prisma/migrations/20261125000000_init/migration.sql` is empty across 27 rows
(18 columns + 3 foreign keys + 6 indexes, T4). M07 ports this design with no rename step and no
drift. SQLite identifiers are case-insensitive (`SELECT ... FROM user` works), but singular and
plural are not synonyms, so the difference is real and is stated rather than hidden.

**The canonical schema has no `CHECK` on `status`.** The allowed values live in Zod
(`task-api/src/schemas/task.ts`), and the Prisma migration leaves the column unconstrained. Keeping
the DDL identical is what makes the parity diff in T4 come out empty. `CHECK` is still taught — on a
scratch table in `examples/constraints-demo.sql`, where it can fail loudly (T11) without touching the
schema M07 inherits.

## How to build it (teach it to the next trainee)

A guide to the many-to-many part, since that is the piece that does not generalise from 1:N
instincts. Use the Task API's own case: a task has many tags, a tag labels many tasks.

1. **Model the two entities as if the other did not exist.** Write `User`, `Task` and `Tag` with
   their own columns only. Resist the urge to add `Tag.taskId`; that is the 1:N shape and it would
   force a tag to belong to exactly one task. The evidence for the final shape is in T3: nine
   columns on `Task`, two on `Tag`, and no column on either referring to the other.
2. **Create the junction with a composite primary key.** `task_tags(task_id, tag_id)` with
   `PRIMARY KEY (task_id, tag_id)`. This is the whole point: the pair is the identity of the row, so
   a duplicate assignment cannot exist. A surrogate `id` plus a `UNIQUE(task_id, tag_id)` would also
   work, but the composite key says it directly and gives you the task→tag index for free (T3 shows
   `pk=1` and `pk=2`; T4 shows the resulting index list).
3. **Give the junction two foreign keys, both cascading.** `task_id → Task.id` and
   `tag_id → Tag.id`, `ON DELETE CASCADE ON UPDATE CASCADE` (T4). Then deleting a task cannot leave
   orphaned assignments. Note that this is only true on connections that enabled
   `PRAGMA foreign_keys` — T11 demonstrates the identical insert failing with the pragma on and
   succeeding with it off, which is SQLite's default.
4. **Index the direction the primary key does not cover.** The composite PK is usable for
   `task_id = ?`, and for `task_id = ? AND tag_id = ?`, but not for `tag_id = ?` alone. That is what
   `task_tags_tag_id_idx` is for (T4).
5. **Seed the pairs, not the entities.** In `task_tags` each row is one assignment with its own
   `assignedAt` (T3). The reference seed produces 32 such rows across 24 tasks and 7 tags (T1). Make
   the distribution uneven on purpose — if every tag is used exactly once, the aggregate exercises in
   step 6 have nothing to distinguish, and a `LEFT JOIN` that should show a zero has no zero to show.
6. **Query from the side whose zero you need.** Starting from `Tag` and `LEFT JOIN`ing the junction
   is the only way an unused tag shows up as `0`; starting from the junction cannot produce a zero
   because there is no row to start from. The mirror case is untagged tasks: start from `Task` with a
   `LEFT JOIN` (`q10`), or use `NOT EXISTS` on the junction (`q17`). Both behaviours are recorded in
   those files' `.expected` output, recorded in T5 and verified in T6.
7. **Prove the delete, don't trust the DDL.** Insert a task with two tag rows, read them back, delete
   the task, and count the assignments again — T8 does exactly this and gets `2` then `0`. The
   cascade is a property of the connection, so the check belongs in the script that writes.

The rest of the module in the order it was built: schema (`01-schema.sql`) → seed
(`02-seed.sql`) → rebuild script that verifies (T1) → 22 exercises with a record/verify gate
(T5, T6) → one transaction file (T8) → injection demo and fix (T9, T10) → constraints demo (T11) →
ERD checked against the database (T13).

## Concepts worth explaining

**What an index is for.** An index is a second, sorted structure over one or more columns, kept in
sync by the database, so the engine can jump to matching rows instead of reading the table. The cost
is write time and disk; the benefit only appears when a query filters or sorts on the indexed columns
in the order the index provides. T7 makes this visible without a benchmark: the same query plans as
`SCAN perf_task` with no index, `SEARCH perf_task USING INDEX perf_task_status_userId_idx
(status=? AND userId=?)` after `CREATE INDEX`, and `SCAN` again when the query says `NOT INDEXED`
even though the index is still there. That third line is the control — it rules out "the plan
changed because something else changed". The real table's plan is the one that matters:
`SEARCH Task USING INDEX Task_userId_status_idx (userId=? AND status=?)` is exactly the
"my todo tasks" query the list endpoint runs.

**Why parameterised queries stop injection.** SQL injection is not a quoting problem, it is a
parsing problem: if caller data is pasted into the statement text, the database cannot tell data
from syntax and will execute whatever the text has become. T9 shows all three consequences at once —
the always-true payload returns all 6 users instead of 1 control row, the comment payload does the
same, and the `UNION` payload returns a user that exists in no table at all. Binding removes the
question instead of answering it: the statement is a constant with `?`, and the value travels
separately, so there is no point at which it can become syntax. T10 runs the identical three
payloads and gets 0 rows each, while the control still returns Ada — the fix is not "reject
everything", it is "stop parsing data as SQL". Note the same script, table and Node runtime in both
blocks; the only change is `?` plus a bound value.

## What tripped me up

- **`NOT NULL` with no default.** `Task.updatedAt` is `notnull=1` and `dflt_value=NULL` (T3), unlike
  `createdAt`, which defaults to `CURRENT_TIMESTAMP`. A raw `INSERT` that omits it fails, and the
  reason is that Prisma's `@updatedAt` normally writes it in application code. Every seed and
  transaction insert has to supply it by hand.
- **`PRAGMA foreign_keys` is per connection.** T11 step 5 rejects a task for a user that does not
  exist; step 6 runs the same statement with the pragma off and it succeeds, leaving an orphan. The
  switch is not stored in the file, so a cascade that works in one script can silently no-op in
  another.
- **`NOT INDEXED` still scans.** I expected an index to be used whenever one existed. T7 shows the
  planner obeying the hint and scanning, which is what makes it a useful control — and a reminder
  that the plan, not the schema, decides.
- **`UNION` injection is not just "more rows".** The obvious attack returns every user; the
  interesting one (T9, attack 2) fabricates a row that does not exist in any table. That changes the
  severity: the attacker can influence data the application will then trust.
- The runner scripts carry comments about `sqlite3` CLI behaviour that cost real time during the
  build. Those notes are not restated here because they are not recorded in `EVIDENCE.md`; they live
  at the call site in `build/scripts/run-all.sh` and `build/db/00-rebuild.sh`.

## Checkpoint evidence

### 1. The schema exists and is deterministic (T1, T2)

```text
rebuilt data/task-api.db
table_name|rows
User|6
Task|24
Tag|7
task_tags|32
```

Identical on a second consecutive run (T2). `PRAGMA foreign_key_check` returned no rows, so no
foreign key is broken by the seed.

### 2. The structure matches the Prisma migration exactly (T4)

```text
27
STRUCTURAL PARITY: columns, foreign keys and indexes identical
```

27 rows compared: 18 columns, 3 foreign keys (`Task.userId → User.id`, `task_tags.task_id →
Task.id`, `task_tags.tag_id → Tag.id`, all `CASCADE`/`CASCADE`), 6 indexes.

### 3. 22 exercises plus the transaction, all reproducible (T5, T6, T12)

```text
recorded  queries/q01-filter-todo.sql
...
recorded  queries/q22-subquery-correlated-latest.sql
recorded  transactions/01-transfer-and-rollback.sql

recorded 23 file(s) against data/task-api.db
```

```text
$ ./scripts/run-all.sh
passed 23, failed 0

$ ./scripts/run-all.sh
passed 23, failed 0
```

Each run deletes and rebuilds the database first (T6), so this is 23/23 on two fresh databases, not
one captured run. Coverage by category, from the T5 filenames: filtering (`q01`–`q03`), sorting
(`q04`), pagination by `LIMIT`/`OFFSET` and by keyset (`q05`, `q06`), `INNER` joins (`q07`, `q08`),
`LEFT` joins (`q09`, `q10`), `GROUP BY` (`q11`, `q12`), `HAVING` (`q13`, `q14`), subqueries scalar /
`IN` / `NOT EXISTS` / correlated (`q15`–`q17`, `q22`), anti-join and the `NOT IN` NULL trap (`q18`),
many-to-many (`q19`, `q20`), and `EXPLAIN QUERY PLAN` (`q21`).

The full index, with each prompt and difficulty, is `build/queries/README.md`. The files themselves,
as recorded in T5:

```text
q01-filter-todo                    q12-aggregate-per-user
q02-filter-overdue                 q13-having-tags-used
q03-filter-null-priority           q14-having-users-done
q04-sort-null-due-date             q15-subquery-scalar-max-priority
q05-pagination-offset              q16-subquery-in-urgent-owners
q06-pagination-keyset              q17-subquery-exists-untagged
q07-join-inner-tasks-users         q18-antijoin-not-in-null-trap
q08-join-inner-three-way           q19-many-to-many-backend-done
q09-join-left-users-tasks          q20-many-to-many-tag-cloud
q10-join-left-tasks-tags           q21-index-explain-query-plan
q11-aggregate-group-by-status      q22-subquery-correlated-latest
```

### 4. The index changes the plan (T7)

```text
--- perf_task: no index on (status, userId) ---
QUERY PLAN
`--SCAN perf_task
--- perf_task: after CREATE INDEX perf_task_status_userId_idx ---
QUERY PLAN
`--SEARCH perf_task USING INDEX perf_task_status_userId_idx (status=? AND userId=?)
--- perf_task: same query, index present but deliberately ignored (NOT INDEXED) ---
QUERY PLAN
`--SCAN perf_task
--- Task: the real table already carries Task_userId_status_idx ---
QUERY PLAN
`--SEARCH Task USING INDEX Task_userId_status_idx (userId=? AND status=?)
```

### 5. The transaction rolls back and commits (T8)

```text
--- step 1: BEGIN, update, ROLLBACK ---
user_1_done_inside_txn
7
user_1_done_after_rollback
3
--- step 2: BEGIN, insert task + tags, COMMIT ---
task_id|title|tag_count
25|Demonstrate a committed transaction|2
--- step 3: BEGIN, DELETE task 25, COMMIT (cascade) ---
task_tags_rows_left_for_25
0
```

Ada has 3 done tasks; inside the transaction 7 are done; after `ROLLBACK` it is back to 3. The
committed insert persists with its 2 tag rows, and deleting the task leaves 0 assignment rows
because the connection has `PRAGMA foreign_keys = ON`.

### 6. Injection succeeds, then fails (T9, T10)

Vulnerable — payload pasted into the statement text (excerpt; full output in T9):

```text
attack 1 · always-true condition
  payload: "' OR '1'='1"
  rows:    6
attack 2 · injected row via UNION
  payload: "' UNION SELECT 1, 'attacker@example.com', 'Mallory' -- "
  rows:    1
    1|attacker@example.com|Mallory
attack 3 · comment out the rest of the query
  payload: "' OR 1=1 -- "
  rows:    6

verdict: VULNERABLE — 3/3 attack payloads returned rows the caller never asked for
```

Fixed — same payloads bound to a constant statement (excerpt; full output in T10):

```text
attack 1 · always-true condition
  rows:    0
attack 2 · injected row via UNION
  rows:    0
attack 3 · comment out the rest of the query
  rows:    0

verdict: BLOCKED — all 3 attack payloads were bound as data and matched nothing
```

The control payload (`ada@example.com`) returned its one legitimate row in both runs, and the demo
is read-only: `User` still holds 6 rows afterwards (T10).

### 7. The ERD matches the database (T13)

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

```text
tables=4 entities=4 columns=18
ERD MATCHES SCHEMA: every table and column, PK and FK marker agrees
```

The check parses this block and compares it against `pragma_table_info` and
`pragma_foreign_key_list`; it found nothing invented in the diagram and nothing missing from it.

### Not evidenced

- No commit or PR is recorded — this module is uncommitted in the working tree (stage 7 is
  `/commit`).
- The "you can explain primary vs foreign keys" item is a spoken checkpoint, not a captured command;
  the material for it is in `build/README.md` and in this write-up.
- The ERD comparison script itself is not committed (T13), so `VALIDATION.md` repeats the comparison
  by hand.

## What I'd do differently

- **Capture each exercise's output into `EVIDENCE.md` at build time**, not only the runner's
  pass/fail. T5 lists the files and T6 proves they reproduce, but a reader who wants the actual rows
  of `q09` or `q13` has to open the `.expected` files. That makes the write-up reach past the
  evidence file for detail, which is exactly what the ordering rule is trying to avoid.
- **Record environment quirks in the evidence when they happen**, instead of only in script
  comments. They cost real time to discover and a comment is a weaker place for the next trainee to
  find them than the evidence file.
- **Write `q21` with the `NOT INDEXED` control the first time.** It was added during validation.
  Without it the `SCAN → SEARCH` difference is suggestive rather than demonstrated.
- **Decide the table naming before writing the DDL.** Mirroring Prisma turned out to be right for
  M07, but the decision came before the schema in my head and after the brief in the plan; settling
  it first would have avoided the one deviation that needs explaining.
- **Write the seed's required shape down before writing it.** The exercises only work if some rows
  have no match and some columns are `NULL` — otherwise an `INNER` join and a `LEFT` join return the
  same thing and the lesson evaporates. I ended up choosing the data shape and the exercise together;
  stating the requirements first (a row with no children, a nullable column with real `NULL`s, a
  parent with zero matches at the far end of the M:N) would have made the exercises easier to design
  and the seed easier to defend.
