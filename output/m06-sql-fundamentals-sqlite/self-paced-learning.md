# M06 Self-Paced Learning — SQL Fundamentals with SQLite

A self-paced lab for Module 6. The point is to build and query a real relational database by hand —
DDL, a deterministic seed, twenty-plus graded queries, a transaction, and a working SQL-injection
demo — before M07 puts Prisma in front of it and hides the SQL.

Everything marked **Reference** is taken from this module's `EVIDENCE.md` (blocks T1–T13), so you can
compare your own results. Do the work yourself first: this material contains the checks, not the
answers.

## How to use this

- **Time:** ~6–8 hours (Week 3, Days 1–2 per the brief). The Friday gate is a branch and a PR.
- **Prereqs:** M05 complete — you are replacing its in-memory store with this schema. Read
  `modules/m06-sql-fundamentals-sqlite/brief.md` and `tasks.md` first, and keep your M05 write-up
  open. You need the `sqlite3` CLI (or DB Browser for SQLite) and Node 24 for the injection scripts.
- **Rules:** SQLite only. No ORM, no Prisma, no `npm install`, no TypeScript. Queries are
  hand-written. Every claim you make about the database must come from a command you ran, not from
  reading your own DDL.
- **Versions:** the reference evidence was captured on `sqlite3` 3.54.0 and Node `v24.22.3`. Check
  yours with `sqlite3 --version` and `node --version` before comparing output byte-for-byte.
- **Workflow:** work in your own folder, one file per exercise, and record real output as you go. If
  something surprises you, write it down at the moment it happens — that note is worth more than a
  tidy summary written afterwards.
- **When stuck:** rebuild the database from scratch first (`./rebuild.sh` or equivalent). Half of all
  "my query is wrong" moments are a stale database.

## Learning objectives

By the end you should be able to:

- Design a 1:N and an M:N relationship, and explain why the junction table has a composite primary
  key.
- Write DDL with `PRIMARY KEY`, `NOT NULL`, `UNIQUE`, `DEFAULT`, and `FOREIGN KEY … ON DELETE
CASCADE`, and prove the constraints actually fire.
- Seed a database deterministically so repeated runs produce identical output.
- Write and verify 20+ query exercises covering filtering, sorting, pagination, `INNER`/`LEFT` joins,
  `GROUP BY`/`HAVING`, and subqueries.
- Use `BEGIN`/`COMMIT`/`ROLLBACK` and show what each one does.
- Demonstrate a real SQL injection against a string-concatenated query and block it with bound
  parameters.
- Read `EXPLAIN QUERY PLAN` output and say which rows the engine actually touched.
- Draw a Mermaid ERD that matches the database you built.

---

## Exercise 1 — Design the schema and write the DDL

**Maps to:** `tasks.md` Build → "Design the Task API schema" and "Write the DDL to create the schema".
**EVIDENCE:** T3 (columns as stored), T4 (columns, foreign keys, indexes).

### Goal

Create a database with four tables — users, tasks, tags, and a `task_tags` junction — with the
constraints that make the relationships true, then inspect what SQLite actually stored.

### Concepts to review

- Tables, rows, primary keys, foreign keys; 1:N vs M:N.
- Why a junction table needs a composite primary key, and what that key prevents.
- `NOT NULL`, `UNIQUE`, `DEFAULT`, `FOREIGN KEY … ON DELETE CASCADE`.
- SQLite's type affinity, and why identifiers get quoted.
- `PRAGMA foreign_keys` being per connection and off by default.

### Steps

1. Create a working folder with a `data/` directory, and make sure `data/` is git-ignored before you
   create anything in it.
2. Write `schema.sql`: `User` (id, email unique, name, createdAt), `Task` (id, title, description
   nullable, status defaulting to `todo`, dueDate nullable, priority nullable, userId not null,
   createdAt, updatedAt), `Tag` (id, name unique), and `task_tags` (task_id, tag_id, assignedAt).
3. Give `task_tags` a **composite** primary key over `(task_id, tag_id)` and two foreign keys, both
   `ON DELETE CASCADE ON UPDATE CASCADE`. Point `Task.userId` at `User.id` the same way.
4. Decide what to index. At minimum: the unique columns, the task list's filters, and the reverse
   lookup on `task_tags`. Write down, for each index, the query it serves — an index without a query
   is just slower writes.
5. Apply it and look at what the database says, not at your file:

   ```sh
   mkdir -p data
   sqlite3 data/m06.db < schema.sql
   sqlite3 data/m06.db ".tables"
   sqlite3 data/m06.db "SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name;"
   ```

6. Dump the columns as stored — type, nullability, default, primary-key position:

   ```sh
   sqlite3 -header -column data/m06.db "SELECT m.name AS table_name, p.name AS column_name, p.type, p.\"notnull\", p.dflt_value, p.pk FROM sqlite_master AS m JOIN pragma_table_info(m.name) AS p WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite_%' ORDER BY m.name, p.cid;"
   ```

7. Dump the foreign keys:

   ```sh
   sqlite3 -header -column data/m06.db "SELECT m.name AS \"table\", f.\"from\" AS \"column\", f.\"table\" AS ref_table, f.\"to\" AS ref_column, f.on_delete FROM sqlite_master AS m JOIN pragma_foreign_key_list(m.name) AS f WHERE m.type = 'table' ORDER BY m.name, f.id;"
   ```

**Reference (EVIDENCE T3):** the reference schema stores 18 columns across four tables. Two details
in that dump are worth predicting before you look: `Task.updatedAt` is `notnull=1` with
`dflt_value=NULL` (no default, so a raw insert must supply it), and `task_tags` reports `pk=1` on
`task_id` and `pk=2` on `tag_id` — the composite key.

**Reference (EVIDENCE T4):** three foreign keys, all `CASCADE`/`CASCADE`: `Task.userId → User.id`,
`task_tags.task_id → Task.id`, `task_tags.tag_id → Tag.id`. Six indexes: two unique
(`User_email_key`, `Tag_name_key`), three on `Task` (`userId`, `status`, `userId + status`), one on
`task_tags(tag_id)`. The `task_id` side is already covered by the composite primary key.

### Self-check

- [ ] `.tables` lists exactly four application tables (plus SQLite's internal ones).
- [ ] Your column dump shows 18 columns, and `Task.updatedAt` has no default.
- [ ] `task_tags` shows `pk=1` and `pk=2` on the two id columns.
- [ ] Your foreign-key dump shows three FKs, all with `on_delete = CASCADE`.
- [ ] You can name the query each of your indexes serves.
- [ ] `data/` is git-ignored.

**Done when:** the pragma dumps — not your `.sql` file — show the constraints you intended.

### Stretch

Add a `CHECK (status IN ('todo','in_progress','done'))` to a _scratch_ copy of the table, try to
insert `'blocked'`, and read the error. Then decide where the allowed values should really live in
this project, and write one sentence defending your answer.

---

## Exercise 2 — Seed deterministically and make the rebuild repeatable

**Maps to:** `tasks.md` Build → "Seed the schema with SQL".
**EVIDENCE:** T1 (create + seed + FK check + counts), T2 (identical second run).

### Goal

Seed the database with fixed SQL and a one-command rebuild, such that running it twice produces
identical answers — which is what makes any recorded query output trustworthy.

### Concepts to review

- Idempotent rebuild: delete the file, apply schema, apply seed.
- Fixed timestamps vs `CURRENT_TIMESTAMP`, and why fixed-width dates sort correctly.
- `PRAGMA foreign_key_check` as a post-seed assertion.
- What data shape the exercises need: a user with no tasks, tasks with no tags, a tag used by
  nothing, and some NULLs.

### Steps

1. Write `seed.sql` with literal values only — no `random()`, no `datetime('now')`, no loops whose
   output depends on time. Use one date format everywhere (`YYYY-MM-DD HH:MM:SS`).
2. Seed at least: several users, more than twenty tasks, several tags, and many tag assignments.
   Deliberately leave gaps: one user with zero tasks, a few tasks with no tags, one tag nobody uses,
   and NULLs in nullable columns.
3. Put `PRAGMA foreign_keys = ON;` as the first statement of the seed.
4. Write `rebuild.sh` that deletes the database file, applies `schema.sql`, applies `seed.sql`, runs
   `PRAGMA foreign_key_check`, and prints counts per table. Make it fail loudly if the check finds
   anything.
5. Run it twice and compare the output:

   ```sh
   ./rebuild.sh
   ./rebuild.sh
   ```

6. Confirm there are no orphan rows:

   ```sh
   sqlite3 data/m06.db "PRAGMA foreign_key_check;"
   ```

**Reference (EVIDENCE T1):** the reference seed lands on 6 users, 24 tasks, 7 tags and 32
assignments, and `PRAGMA foreign_key_check` returns no rows. Your own seed may land on different
totals — step 2 only asks for more than twenty tasks — but whatever totals you get must repeat
exactly on the next run.

**Reference (EVIDENCE T2):** a second consecutive rebuild prints exactly the same counts. That
property is what every later `.expected` file depends on.

### Self-check

- [ ] Two consecutive rebuilds print identical output.
- [ ] `PRAGMA foreign_key_check` prints nothing.
- [ ] The seed contains no time-dependent or random values.
- [ ] Your data includes a zero-task user, untagged tasks, an unused tag, and some NULLs.
- [ ] Rebuilding from a deleted database file works with one command.

**Done when:** you can delete `data/`, run one command, and get the same numbers back.

### Stretch

Break it on purpose: insert a task with a `userId` that does not exist, once with
`PRAGMA foreign_keys = ON` and once with it `OFF`. Explain the two different outcomes in one
sentence each, then clean up.

---

## Exercise 3 — Write 20+ graded exercises and a verify gate

**Maps to:** `tasks.md` Build → "Write and run at least 20 of your own graded query exercises".
**EVIDENCE:** T5 (recorded files), T6 (verified twice), T12 (the single gate).

### Goal

Write at least twenty of your own exercises covering every required category, and a runner that
proves each output is still what it was when you recorded it.

### Concepts to review

- `WHERE`, comparison and `LIKE`; `ORDER BY` with `NULLS LAST`; `LIMIT`/`OFFSET` vs keyset paging.
- `INNER` vs `LEFT` join, and what a `NULL` in the result means.
- `GROUP BY` with `count`/`sum` and conditional aggregation (`sum(CASE WHEN …)`); `HAVING` vs
  `WHERE`.
- Scalar, `IN`, `EXISTS`, and correlated subqueries; the `NOT IN` + `NULL` trap.
- Many-to-many traversal through the junction, and counting from the side that must show a zero.
- `EXPLAIN QUERY PLAN` and what `SCAN` vs `SEARCH … USING INDEX` tells you.

### Steps

1. One file per exercise, named so the category is obvious (`q01-filter-…`, `q07-join-…`). Put the
   prompt, the category, and a sentence about _why_ the query is shaped that way at the top.
2. Cover, at minimum: filtering, sorting, pagination both ways, `INNER` join, `LEFT` join, `GROUP BY`,
   `HAVING`, and at least one subquery. The reference set is 22 exercises (23 files once the
   transaction is included) — aim past the minimum so one weak exercise does not hide a missing
   category.
3. Every query that returns multiple rows needs an `ORDER BY` that makes the order total. If two rows
   can tie on your sort key, add the id — otherwise your recorded output is not reproducible.
4. Write `run-all.sh`: rebuild the database, run each file, diff against a `.expected` file, exit
   non-zero on any mismatch. Add a `--record` mode that writes the `.expected` files.
5. Record, then verify:

   ```sh
   ./run-all.sh --record
   ./run-all.sh
   ./run-all.sh
   ```

6. Force one failure on purpose (edit a `.expected` file, run the gate, restore it) so you have seen
   it fail for the right reason.

**Reference (EVIDENCE T5):** 23 files were recorded — 22 exercises in `queries/` plus one file in
`transactions/` — against a freshly built database.

**Reference (EVIDENCE T6):** two consecutive `./run-all.sh` runs each printed `passed 23, failed 0`,
with the database deleted and rebuilt first each time.

### Self-check

- [ ] At least 20 exercise files, covering every required category.
- [ ] Every multi-row query has a deterministic `ORDER BY`.
- [ ] `./run-all.sh` passes twice in a row from a rebuilt database.
- [ ] You have seen the gate fail on a deliberately corrupted expectation and exit non-zero.
- [ ] You can explain what at least three of your queries would return wrong if the join type were
      flipped.

**Done when:** one command rebuilds the database and proves all your recorded outputs still match.

### Stretch

Add a query that returns a zero count for a row with no matches, then write the same question from
the other side (starting from the junction instead of the entity) and explain why one version can
show `0` and the other cannot.

---

## Exercise 4 — One explicit transaction and every constraint broken

**Maps to:** `tasks.md` Build → "Write at least one query inside an explicit transaction".
**EVIDENCE:** T8 (rollback/commit witnesses), T11 (real constraint errors).

### Goal

Prove to yourself that `ROLLBACK` discards work and `COMMIT` keeps it, and that each constraint in
your schema actually rejects bad data — by reading the errors, not by trusting the DDL.

### Concepts to review

- ACID at the level you can observe: atomicity and durability.
- What is visible inside a transaction vs after it.
- `ON DELETE CASCADE` only acting when `PRAGMA foreign_keys = ON` is set on that connection.
- `CHECK` vs validation in application code, and why this project keeps the status values in Zod.

### Steps

1. Write one transaction file with three witnessed steps:
   - `SELECT` a count before you start, then `BEGIN`, update some rows, `SELECT` the count inside the
     transaction, `ROLLBACK`, and `SELECT` it again. The inside number must differ and the final
     number must match the first.
   - `BEGIN`, insert a task plus two tag assignments, `COMMIT`, then `SELECT` back the task and its
     tag count.
   - `BEGIN`, delete that task, `COMMIT`, then count its tag assignments — the cascade should have
     removed them.
2. Use fixed ids and fixed timestamps so the file can be replayed with identical output. Undo the
   committed insert at the end, or your second run will differ.
3. Start the file with `PRAGMA foreign_keys = ON;`. Then copy the file into your runner so its output
   is verified like every exercise.
4. Write `constraints.sql` that is _expected to fail_, one statement at a time: a `NULL` into a
   `NOT NULL` column, a duplicate unique value, a `CHECK` violation on a scratch table, and a task
   pointing at a user that does not exist.
5. Then run the last one with `PRAGMA foreign_keys = OFF` to see it succeed — and clean up the orphan
   immediately, while the pragma is back on.

   ```sh
   sqlite3 data/m06.db < constraints.sql
   echo "exit=$?"
   ```

**Reference (EVIDENCE T8):** inside the transaction 7 tasks were done; after `ROLLBACK` the count was
back to 3. The committed insert then read back as one task with 2 tag rows, and after deleting the
task the assignment count was 0. Your own seed will start and end on different numbers — the property
to match is that the inside count differs from the starting count and the after-rollback count returns
to it. The committed count and the cascade count are absolute: 2 tag rows, then 0.

**Reference (EVIDENCE T11):** the real errors were `NOT NULL constraint failed`,
`UNIQUE constraint failed`, `CHECK constraint failed`, and `FOREIGN KEY constraint failed`; the same
foreign-key insert then succeeded with the pragma off. The file exits 1, which is the point.

### Self-check

- [ ] Your two counts around `ROLLBACK` differ, and the after-value equals the before-value.
- [ ] The committed insert is readable after `COMMIT`, including its related rows.
- [ ] The delete leaves zero related rows (cascade).
- [ ] You reproduced at least four distinct constraint errors and can quote the text.
- [ ] You showed the foreign-key insert succeeding with the pragma off, then cleaned it up.
- [ ] Replaying the transaction file produces identical output.

**Done when:** every claim about the transaction is backed by a printed count, and every constraint
has been broken on purpose.

### Stretch

In one sentence each: which constraints in your schema are enforced by the database, and which rules
are enforced only in application code (and why that split is deliberate here)?

---

## Exercise 5 — SQL injection, the query plan, and the ERD

**Maps to:** `tasks.md` Build → "Write a vulnerable, string-concatenated query and demonstrate a
successful SQL injection", "Fix that same query with parameters", "Draw the ERD in Mermaid".
**EVIDENCE:** T9 (vulnerable), T10 (fixed), T7 (plan), T13 (ERD check).

### Goal

Show an injection working, then show the parameterised version blocking the same bytes; read a real
query plan before and after an index; and verify that your Mermaid ERD matches the database.

### Concepts to review

- Why interpolation makes caller data indistinguishable from SQL syntax.
- Why binding is structural, not escaping — and why escaping is the wrong mental model.
- `UNION` injection returning data that exists in no table.
- `SCAN` vs `SEARCH … USING INDEX`; why a leading wildcard or a function on a column can disable an
  index.
- Mermaid `erDiagram` syntax and what PK/FK/UK markers mean.

### Steps

1. Put your attack payloads in one JSON file: one control value that exists, and at least three
   attacks — an always-true condition, a `UNION` that fabricates a row, and a comment that truncates
   the predicate.
2. Write `vulnerable.mjs` that builds the statement with string interpolation
   (`` `… WHERE "email" = '${value}' …` ``) and prints the SQL it ran, the row count, and the rows.
3. Write `safe.mjs` that prepares a constant statement with `?` and binds the identical payloads.
4. Use Node 24's built-in `node:sqlite` so there is nothing to install. If your default `node` is
   newer or older, switch first — the repo pins 24 in `task-api/.nvmrc` (`nvm use 24`):

   ```sh
   node --version          # expect v24.x
   node vulnerable.mjs
   node safe.mjs
   ```

5. Make both scripts exit non-zero if the outcome is not the one they are supposed to prove, so
   neither can silently degrade into a demo that "passes" while showing nothing.
6. Compare plans on a column no index covers yet, then add one, then keep it and tell the planner
   to ignore it. `title` is a good subject because nothing in the schema indexes it:

   ```sh
   sqlite3 data/m06.db "EXPLAIN QUERY PLAN SELECT id FROM task WHERE title = 'x';"
   sqlite3 data/m06.db "CREATE INDEX task_title ON task (title);"
   sqlite3 data/m06.db "EXPLAIN QUERY PLAN SELECT id FROM task WHERE title = 'x';"
   sqlite3 data/m06.db "EXPLAIN QUERY PLAN SELECT id FROM task NOT INDEXED WHERE title = 'x';"
   sqlite3 data/m06.db "EXPLAIN QUERY PLAN SELECT id FROM task WHERE status = 'done' AND userId = 1;"
   ```

   The last line is the one that matters for the Task API: it should pick the composite index your
   schema already declares. When you are done, drop the scratch index so your schema stays as
   designed (`DROP INDEX task_title;`).

7. Put an `erDiagram` in your README, then check it against the database rather than by eye: every
   table and column must appear on both sides, and every `pk > 0` column must carry `PK`, every
   foreign-key column `FK`.

**Reference (EVIDENCE T9):** the vulnerable script returned 6 rows for `' OR '1'='1`, 6 for
`' OR 1=1 -- `, and 1 forged row (`attacker@example.com`, `Mallory`) for the `UNION` payload, with
the verdict `VULNERABLE — 3/3 attack payloads returned rows the caller never asked for`. Six is just
how many users the reference seed had; the property to match is that every attack returned rows the
control never asked for, and that the `UNION` row exists in no table.

**Reference (EVIDENCE T10):** the fixed script returned 0 rows for all three attacks while the
control still returned its one real row (Ada in the reference seed), with the verdict
`BLOCKED — all 3 attack payloads were bound as data and matched nothing`. The demo is read-only:
`User` still held 6 rows afterwards.

**Reference (EVIDENCE T7):** `SCAN` before the index, `SEARCH … USING INDEX … (status=? AND userId=?)`
after it, `SCAN` again with `NOT INDEXED` while the index was still present, and
`SEARCH … Task_userId_status_idx` on the real table. The `NOT INDEXED` line is the control: it rules
out "the plan changed because something else changed". The reference ran this on a scratch table; the
steps above use the real `Task` table instead, so your output names `task_title` rather than the
scratch index.

**Reference (EVIDENCE T13):** `tables=4 entities=4 columns=18` and
`ERD MATCHES SCHEMA: every table and column, PK and FK marker agrees`.

### Self-check

- [ ] The control payload returns exactly its one row in both scripts.
- [ ] All three attacks return data in the vulnerable script; the `UNION` one returns a row that is
      not in any table.
- [ ] The same three payloads return zero rows in the fixed script.
- [ ] Both scripts exit 0 only when they proved their own claim.
- [ ] You can show `SCAN → SEARCH → SCAN (NOT INDEXED)` for one filter, and name the index the real
      table's plan chose.
- [ ] Your ERD check reports the same table and column count as `pragma_table_info`, with PK/FK
      markers agreeing.

**Done when:** the injection demo shows both halves with real output, and the ERD is checked by
script rather than by eye.

### Stretch

Take one index from your schema, drop it, and find the query in your exercise set whose plan changes.
If none changes, explain why — a small table may leave the planner with nothing to gain.

---

## Evidence checkpoints (from `EVIDENCE.md`)

Use these as comparison points, not as copy-paste answers:

- T1 / T2: rebuild produces 6 users, 24 tasks, 7 tags, 32 assignments; a second run is identical;
  `PRAGMA foreign_key_check` clean.
- T3: 18 columns as stored, `Task.updatedAt` not-null with no default, composite PK on `task_tags`.
- T4: 27-row structural diff against the Prisma migration is empty — 18 columns, 3 cascading FKs,
  6 indexes.
- T5 / T6 / T12: 23 files recorded, then `passed 23, failed 0` twice from a rebuilt database.
- T7: `SCAN` → `SEARCH … USING INDEX` → `SCAN` (`NOT INDEXED`) → `SEARCH … Task_userId_status_idx`.
- T8: 7 done inside the transaction, 3 after `ROLLBACK`; committed task with 2 tag rows; 0 after
  cascade delete.
- T9 / T10: vulnerable leaks 3/3 (including a forged row); parameterised blocks 3/3; control works in
  both; database still has 6 users.
- T11: `NOT NULL`, `UNIQUE`, `CHECK`, `FOREIGN KEY` errors captured; the FK insert succeeds with the
  pragma off; cleanup leaves 24 tasks and 0 orphans.
- T13: `tables=4 entities=4 columns=18`, ERD matches on every table, column, PK and FK marker.

## Notes / limits

- This guide is grounded in `EVIDENCE.md` only. It does not claim a PR merge — nothing is committed
  yet.
- The reference evidence was captured on `sqlite3` 3.54.0. `EXPLAIN QUERY PLAN` output format is
  version-specific, so that one comparison may legitimately look different on your machine: check
  `sqlite3 --version` before assuming a mistake.
- The original build hit `sqlite3` CLI behaviour that cost real time (the notes live in the build's
  script comments). It is not restated here because it is not in `EVIDENCE.md`; if you hit it, note
  the exact command and output in your own evidence.
- If you hit a different bug, capture it the same way: the command, the exit code, the real output.
