# M06 — EVIDENCE

Captured during `/apply`. Every block below is real command output from this machine; nothing
is written from memory or edited to look tidier.

- when: 2026-12-11T00:45Z–00:58Z
- pinned runtime: Node `v24.22.3` (`.nvmrc` → 24)
- database tool: `sqlite3 3.54.0 2026-04-09`
- working directory for every command: `output/m06-sql-fundamentals-sqlite/build`, unless the
  block says otherwise

## T1 — Schema DDL: create, seed, verify foreign keys

- command: `./db/00-rebuild.sh`
- exit: 0

```text
rebuilt data/task-api.db
table_name|rows
User|6
Task|24
Tag|7
task_tags|32
```

`PRAGMA foreign_key_check` returned no rows (a violation would have aborted the script), and
the row counts are the seed's intended shape: 6 users, 24 tasks, 7 tags, 32 assignments.

## T2 — The rebuild is deterministic

- command: `./db/00-rebuild.sh` (second consecutive run)
- exit: 0

```text
rebuilt data/task-api.db
table_name|rows
User|6
Task|24
Tag|7
task_tags|32
```

Identical to T1. This is the property the `.expected` files depend on.

## T3 — Schema as the database actually stores it

- command: `sqlite3 data/task-api.db` with
  `SELECT m.name, p.name, p.type, p."notnull", p.dflt_value, p.pk FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE m.type='table' AND m.name NOT LIKE 'sqlite_%' ORDER BY m.name, p.cid;`
- exit: 0

```text
table_name|column_name|type|notnull|dflt_value|pk
Tag|id|INTEGER|1|NULL|1
Tag|name|TEXT|1|NULL|0
Task|id|INTEGER|1|NULL|1
Task|title|TEXT|1|NULL|0
Task|description|TEXT|0|NULL|0
Task|status|TEXT|1|'todo'|0
Task|dueDate|DATETIME|0|NULL|0
Task|priority|INTEGER|0|NULL|0
Task|userId|INTEGER|1|NULL|0
Task|createdAt|DATETIME|1|CURRENT_TIMESTAMP|0
Task|updatedAt|DATETIME|1|NULL|0
User|id|INTEGER|1|NULL|1
User|email|TEXT|1|NULL|0
User|name|TEXT|1|NULL|0
User|createdAt|DATETIME|1|CURRENT_TIMESTAMP|0
task_tags|task_id|INTEGER|1|NULL|1
task_tags|tag_id|INTEGER|1|NULL|2
task_tags|assignedAt|DATETIME|1|CURRENT_TIMESTAMP|0
```

Two details worth noting, both visible above: `Task.updatedAt` is `notnull=1` with
`dflt_value=NULL` (Prisma writes it, so raw inserts must supply it), and `task_tags` has a
composite primary key (`pk=1` on `task_id`, `pk=2` on `tag_id`).

## T4 — Parity with the Prisma migration that M07 will port

- setup: `sqlite3 /tmp/prisma-parity.db < task-api/prisma/migrations/20261125000000_init/migration.sql`
- command: the same 27-line structural dump (columns, foreign keys, indexes) run against both
  databases, then `diff`
- exit: 0

```text
27
STRUCTURAL PARITY: columns, foreign keys and indexes identical
```

27 rows compared: 18 columns, 3 foreign keys (`Task.userId → User.id`, `task_tags.task_id →
Task.id`, `task_tags.tag_id → Tag.id`, all `CASCADE`/`CASCADE`), 6 indexes (`User_email_key`,
`Tag_name_key`, `Task_userId_idx`, `Task_status_idx`, `Task_userId_status_idx`,
`task_tags_tag_id_idx`). Nothing differs, so M07 inherits this design without drift.

## T5 — 22 exercises plus the transaction, recorded

- command: `./scripts/run-all.sh --record`
- exit: 0

```text
recorded  queries/q01-filter-todo.sql
recorded  queries/q02-filter-overdue.sql
recorded  queries/q03-filter-null-priority.sql
recorded  queries/q04-sort-null-due-date.sql
recorded  queries/q05-pagination-offset.sql
recorded  queries/q06-pagination-keyset.sql
recorded  queries/q07-join-inner-tasks-users.sql
recorded  queries/q08-join-inner-three-way.sql
recorded  queries/q09-join-left-users-tasks.sql
recorded  queries/q10-join-left-tasks-tags.sql
recorded  queries/q11-aggregate-group-by-status.sql
recorded  queries/q12-aggregate-per-user.sql
recorded  queries/q13-having-tags-used.sql
recorded  queries/q14-having-users-done.sql
recorded  queries/q15-subquery-scalar-max-priority.sql
recorded  queries/q16-subquery-in-urgent-owners.sql
recorded  queries/q17-subquery-exists-untagged.sql
recorded  queries/q18-antijoin-not-in-null-trap.sql
recorded  queries/q19-many-to-many-backend-done.sql
recorded  queries/q20-many-to-many-tag-cloud.sql
recorded  queries/q21-index-explain-query-plan.sql
recorded  queries/q22-subquery-correlated-latest.sql
recorded  transactions/01-transfer-and-rollback.sql

recorded 23 file(s) against data/task-api.db
```

## T6 — Verification from a fresh rebuild, twice

- command: `./scripts/run-all.sh` (each run deletes and rebuilds `data/task-api.db` first)
- exit: 0 (both runs)

```text
$ ./scripts/run-all.sh
passed 23, failed 0

$ ./scripts/run-all.sh
passed 23, failed 0
```

Every one of the 23 outputs matched its `.expected` file on both runs. T5 recorded the files,
so T6 is what proves they are reproducible rather than merely captured once: 23/23 on a second
and third fresh database.

## T7 — Index demonstration: `SCAN` before, `SEARCH` after

- file: `queries/q21-index-explain-query-plan.expected` (captured by T5, verified by T6)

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

This is the actual planner output on `sqlite3` 3.54.0, not an expected answer written by hand.
The `NOT INDEXED` line is the control: the index is present and the planner still scans, so the
difference in the second plan really is the index and not some other change. The last plan shows
the real schema's composite index being chosen for the Task API's "my todo tasks" query shape.

## T8 — Explicit transaction: ROLLBACK discards, COMMIT keeps

- file: `transactions/01-transfer-and-rollback.expected` (captured by T5, verified by T6)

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

Ada starts with 3 done tasks; inside the transaction 7 are done; after `ROLLBACK` it is back to 3. The committed insert then persists (task 25 with its 2 tag rows), and step 3's delete shows
the cascade removing those rows because the connection has `PRAGMA foreign_keys = ON`.

## T9 — SQL injection succeeds against the vulnerable query

- command: `node injection/vulnerable.mjs` (Node v24.22.3)
- exit: 0

```text
control · a real address
  payload: "ada@example.com"
  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = 'ada@example.com' ORDER BY "id"
  rows:    1
    1|ada@example.com|Ada Lovelace

attack 1 · always-true condition
  payload: "' OR '1'='1"
  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = '' OR '1'='1' ORDER BY "id"
  rows:    6
    1|ada@example.com|Ada Lovelace
    2|grace@example.com|Grace Hopper
    3|alan@example.com|Alan Turing
    4|katherine@example.com|Katherine Johnson
    5|linus@example.com|Linus Torvalds
    6|barbara@example.com|Barbara Liskov

attack 2 · injected row via UNION
  payload: "' UNION SELECT 1, 'attacker@example.com', 'Mallory' -- "
  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = '' UNION SELECT 1, 'attacker@example.com', 'Mallory' -- ' ORDER BY "id"
  rows:    1
    1|attacker@example.com|Mallory

attack 3 · comment out the rest of the query
  payload: "' OR 1=1 -- "
  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = '' OR 1=1 -- ' ORDER BY "id"
  rows:    6
    1|ada@example.com|Ada Lovelace
    2|grace@example.com|Grace Hopper
    3|alan@example.com|Alan Turing
    4|katherine@example.com|Katherine Johnson
    5|linus@example.com|Linus Torvalds
    6|barbara@example.com|Barbara Liskov

verdict: VULNERABLE — 3/3 attack payloads returned rows the caller never asked for
```

The control returns its one legitimate row, which is what makes the attacks meaningful: the
same script, same database, same statement shape. Attack 2 returns a user that exists in no
table, proving the leak is not just "more rows" but arbitrary data.

## T10 — The parameterised fix blocks the identical payloads

- command: `node injection/safe.mjs` (Node v24.22.3)
- exit: 0

```text
control · a real address
  payload: "ada@example.com"
  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = ? ORDER BY "id"
  rows:    1
    1|ada@example.com|Ada Lovelace

attack 1 · always-true condition
  payload: "' OR '1'='1"
  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = ? ORDER BY "id"
  rows:    0

attack 2 · injected row via UNION
  payload: "' UNION SELECT 1, 'attacker@example.com', 'Mallory' -- "
  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = ? ORDER BY "id"
  rows:    0

attack 3 · comment out the rest of the query
  payload: "' OR 1=1 -- "
  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = ? ORDER BY "id"
  rows:    0

verdict: BLOCKED — all 3 attack payloads were bound as data and matched nothing
```

Same payloads, same table, same Node runtime; the only change is `?` plus a bound value. The
control still returns Ada, so the fix is not "reject everything" — it is "stop parsing data as
SQL".

The demo is read-only: `sqlite3 data/task-api.db 'SELECT count(*) FROM "User";'` still returns
`6` afterwards.

## T11 — Every constraint, broken on purpose

- command: `sqlite3 data/task-api.db < examples/constraints-demo.sql` (with `.headers on`)
- exit: 1 (expected — the errors are the point)

```text
--- 1. DEFAULT fills in a column you omit ---
id|email|status
1|one@example.com|todo
--- 2. NOT NULL rejects an explicit NULL ---
Error near line 32: NOT NULL constraint failed: constraint_demo.email
--- 3. UNIQUE rejects the second use of an email ---
Error near line 35: UNIQUE constraint failed: constraint_demo.email
--- 4. CHECK rejects a status outside the allowed set ---
Error near line 38: CHECK constraint failed: status
--- 5. FOREIGN KEY rejects a task for a user that does not exist ---
Error near line 41: FOREIGN KEY constraint failed
--- 6. the same insert succeeds with foreign_keys OFF, which is why the switch matters ---
id|title|userId
900|orphan task|999
--- cleanup done: the database is back to its seeded state ---
tasks
24
orphan_tasks
0
```

Step 6 is the load-bearing one: the identical statement that failed in step 5 succeeds with
`PRAGMA foreign_keys = OFF`, which is the default for every new SQLite connection. The cleanup
leaves 24 tasks and zero orphan rows.

## T12 — The gate

- command: `./scripts/run-all.sh` (rebuild → run 23 files → diff → exit code)
- exit: 0

The gate is the same command as T6; it is listed again because it is the single check a
reviewer or CI should run. It fails loudly (`MISMATCH`, unified diff, exit 1) if the schema,
the seed or any exercise output drifts, so no exercise can quietly become wrong.

## T13 — The Mermaid ERD matches the schema that was built

- method: a one-off script parses the ` ```mermaid ` block in `build/README.md` into
  entity → column → key markers, then compares it against `pragma_table_info` and
  `pragma_foreign_key_list` for every table in `data/task-api.db` (every table/column must
  appear on both sides, and every `pk > 0` column must carry `PK`, every FK column `FK`)
- exit: 0

```text
tables=4 entities=4 columns=18
ERD MATCHES SCHEMA: every table and column, PK and FK marker agrees
```

Four tables and eighteen columns on both sides, with no attribute invented in the diagram and
none missing from it. The script is not committed — it was a check run during `/apply` — so
stage 6 (`VALIDATION.md`) repeats the comparison by hand from the same three sources: the
README block, the column dump in T3, and the foreign-key list.
