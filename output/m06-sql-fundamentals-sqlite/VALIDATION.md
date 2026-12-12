# M06 Self-Paced Work — Validation

Stage 6 of the Build-to-Teach cycle. I built `output/m06-sql-fundamentals-sqlite/self-paced-work/`
from `../self-paced-learning.md` alone and ran every command block in that material there. Nothing in
this folder imports from `../build/`; the only shared inputs are the module's written material and the
reference numbers in `../EVIDENCE.md`.

**Environment**

```text
$ sqlite3 --version
3.54.0 2026-04-09 12:25:13 8fa8248e303219400c646a885e36dfc52eae33d83f4412e3f369b2be5373aapl (64-bit)

$ node --version
v24.22.3
```

The machine's default `node` is `v26.13.0`, so I ran the scripts with Node 24 on `PATH` (the repo
pins 24 in `task-api/.nvmrc`). The material warns about exactly this in Exercise 5 step 4.

**Independence**

The second solution was written from the material's instructions, not copied from the build. Its
seed uses different people and timestamps, which is why the counts in the reference blocks are met by
property (repeatable, before = after) rather than by matching digits. That difference is what exposed
the findings below.

---

## Exercise 1 — schema and DDL

```text
$ rm -rf data && mkdir -p data && sqlite3 data/m06.db < schema.sql
exit=0

$ sqlite3 data/m06.db ".tables"
Tag     Task     User    task_tags

$ sqlite3 data/m06.db "SELECT name FROM sqlite_master WHERE type = 'index' AND sql IS NOT NULL ORDER BY name;"
Tag_name_key
Task_status_idx
Task_userId_idx
Task_userId_status_idx
User_email_key
task_tags_tag_id_idx
```

Column dump (18 rows, unedited):

```text
table_name  column_name    type    notnull     dflt_value        pk
----------  -----------  --------  -------  -----------------  --
Tag         id           INTEGER         1                      1
Tag         name         TEXT            1                      0
Task        id           INTEGER         1                      1
Task        title        TEXT            1                      0
Task        description  TEXT            0                      0
Task        status       TEXT            1  'todo'              0
Task        dueDate      DATETIME        0                      0
Task        priority     INTEGER         0                      0
Task        userId       INTEGER         1                      0
Task        createdAt    DATETIME        1  CURRENT_TIMESTAMP   0
Task        updatedAt    DATETIME        1                      0
User        id           INTEGER         1                      1
User        email        TEXT            1                      0
User        name         TEXT            1                      0
User        createdAt    DATETIME        1  CURRENT_TIMESTAMP   0
task_tags   task_id      INTEGER         1                      1
task_tags   tag_id       INTEGER         1                      2
task_tags   assignedAt   DATETIME        1  CURRENT_TIMESTAMP   0
```

Foreign keys:

```text
  table    column   ref_table  ref_column  on_delete
---------  -------  ---------  ----------  ---------
Task       userId   User       id          CASCADE
task_tags  tag_id   Tag        id          CASCADE
task_tags  task_id  Task       id          CASCADE
```

Exit code 0 throughout.

- [x] Four application tables.
- [x] 18 columns; `Task.updatedAt` is `notnull=1` with no default.
- [x] `task_tags` shows `pk=1` on `task_id`, `pk=2` on `tag_id`.
- [x] Three foreign keys, all `CASCADE`.
- [x] Six named indexes, each with a query it serves recorded in `README.md`.
- [x] `data/` is git-ignored — `git check-ignore -v data/m06.db` returns
      `self-paced-work/.gitignore:2:data/`.

**PASS**

## Exercise 2 — deterministic seed and rebuild

```text
$ ./rebuild.sh
rebuilt data/m06.db
table_name  rows
----------  ----
User           6
Task          24
Tag            7
task_tags     32

$ ./rebuild.sh
rebuilt data/m06.db
table_name  rows
----------  ----
User           6
Task          24
Tag            7
task_tags     32

$ sqlite3 data/m06.db "PRAGMA foreign_key_check;"
```

The last command printed nothing. `grep -nE "random|datetime\(|date\(|CURRENT_TIMESTAMP|strftime"
seed.sql` returns no matches: every value is a literal.

- [x] Two consecutive rebuilds print identical output.
- [x] `PRAGMA foreign_key_check` prints nothing.
- [x] No time-dependent or random values in the seed.
- [x] Shape includes a zero-task user (`q09`), untagged tasks (`q10`, `q17`), unused tags (`q20`),
      and NULLs in description/priority/dueDate (`q03`, `q18`).
- [x] `rm -rf data && ./rebuild.sh` recreates everything with one command.

**PASS**

## Exercise 3 — graded exercises and the verify gate

```text
$ ./run-all.sh --record
recorded 23 file(s) against data/m06.db

$ ./run-all.sh
passed 23, failed 0

$ ./run-all.sh
passed 23, failed 0
```

`run-all.sh` deletes and rebuilds the database on every invocation, so both passes are on a fresh
database. 22 files are in `queries/`, one in `transactions/`.

Deliberate failure — append a bogus row to one expectation and run the gate:

```text
$ cp queries/q01-filter-done.expected /tmp/q01.bak
$ printf '9|injected row\n' >> queries/q01-filter-done.expected
$ ./run-all.sh
MISMATCH  queries/q01-filter-done.sql
--- queries/q01-filter-done.expected
+++ /dev/fd/63
@@ -7,4 +7,3 @@
 12|Model the tag join table
 16|Benchmark the composite index
 21|Fix the NULL sort order
-9|injected row
...
passed 22, failed 1
failed: queries/q01-filter-done.sql
exit=1

$ cp /tmp/q01.bak queries/q01-filter-done.expected
$ ./run-all.sh
passed 23, failed 0
```

- [x] 22 exercise files, covering filtering (`q01`–`q03`), sorting (`q04`), offset and keyset
      pagination (`q05`, `q06`), `INNER` and three-way joins (`q07`, `q08`), `LEFT` joins
      (`q09`, `q10`), `GROUP BY` (`q11`, `q12`), `HAVING` (`q13`, `q14`), scalar/`IN`/`NOT EXISTS`/
      correlated subqueries (`q15`–`q17`, `q22`), the `NOT IN` NULL trap (`q18`), many-to-many
      (`q19`, `q20`), and `EXPLAIN QUERY PLAN` (`q21`).
- [x] Every multi-row result has an `ORDER BY`; the only files without one are `q18` and `q21`,
      which each return a single aggregate row or a single plan.
- [x] The gate passes twice from a rebuilt database.
- [x] The gate was seen failing for the right reason and exiting 1.
- [ ] "What would flip if the join type changed" is a written explanation, not a command; not
      machine-checked here.

Stretch: `q09`, `q10` and `q20` all show `0` from the side that keeps the row (User, Task, Tag). The
junction-first version cannot show those rows at all, because there is no junction row to start from.

**PASS**

## Exercise 4 — transaction and every constraint

Transaction, run directly and then replayed through the gate (identical output both times):

```text
$ sqlite3 data/m06.db < transactions/01-transfer-and-rollback.sql
before|8
inside|10
after_rollback|8
committed|99|Transaction witness|2
after_delete|0
exit=0

$ ./run-all.sh
passed 23, failed 0
```

The inside count (10) differs from the start (8); after `ROLLBACK` it is 8 again. The committed task
reads back with 2 tag rows, and after deleting it the assignment count is 0.

Constraints, expected to fail:

```text
$ sqlite3 data/m06.db < constraints.sql
Error near line 5: NOT NULL constraint failed: User.name
Error near line 9: UNIQUE constraint failed: User.email
Error near line 14: CHECK constraint failed: status
Error near line 18: FOREIGN KEY constraint failed
cleanup|24
orphans|0
exit=1

$ sqlite3 data/m06.db "SELECT (SELECT count(*) FROM \"Task\"), (SELECT count(*) FROM \"User\"), (SELECT count(*) FROM pragma_foreign_key_check);"
24|6|0
```

The foreign-key insert immediately after the `PRAGMA foreign_keys = OFF` line produced no error, which
is the point: the pragma is per connection. The script removed the orphan and the scratch table, and
running it a second time produced the same four errors and the same clean state.

- [x] Counts around `ROLLBACK` differ, and the after-value equals the before-value.
- [x] The committed insert and its two related rows are readable after `COMMIT`.
- [x] The delete leaves zero related rows.
- [x] Four distinct errors reproduced with their real text (`NOT NULL`, `UNIQUE`, `CHECK`,
      `FOREIGN KEY`).
- [x] The FK insert succeeds with the pragma off, then is cleaned up.
- [x] The transaction file replays with identical output.
- [ ] The stretch asks for prose about DB-enforced vs application-enforced rules; not
      machine-checked.

**PASS**

## Exercise 5 — injection, plan, and ERD

Injection (key lines from the full output; the run also printed every SQL statement and row):

```text
$ node vulnerable.mjs
control (address that exists)
  rows:    1
always-true condition
  rows:    6
comment truncation
  rows:    6
union forgery
  rows:    1
    99|attacker@example.com|Mallory
verdict: VULNERABLE — 3/3 attack payloads returned rows the caller never asked for
exit=0

$ node safe.mjs
control (address that exists)
  rows:    1
always-true condition
  rows:    0
comment truncation
  rows:    0
union forgery
  rows:    0
verdict: BLOCKED — all 3 attack payloads were bound as data and matched nothing
exit=0

$ sqlite3 data/m06.db "SELECT count(*) FROM \"User\";"
6
```

The statement text was identical between the two scripts except for `?` and the bound value. The
`UNION` row (`attacker@example.com`, `Mallory`) exists in no table.

Negative controls on the scripts themselves:

- Breaking the control value to an address that does not exist made `safe.mjs` print
  `verdict: unexpected — control rows: 0, leaked: 0, users: 6` and exit 1.
- The same break made `vulnerable.mjs` print `control ok: false` and exit 1, even though its attacks
  still leaked 3/3. Neither script can pass while proving nothing.

Query plan comparison:

```text
$ sqlite3 data/m06.db "EXPLAIN QUERY PLAN SELECT id FROM task WHERE title = 'x';"
QUERY PLAN
`--SCAN task

$ sqlite3 data/m06.db "CREATE INDEX task_title ON task (title);"

$ sqlite3 data/m06.db "EXPLAIN QUERY PLAN SELECT id FROM task WHERE title = 'x';"
QUERY PLAN
`--SEARCH task USING COVERING INDEX task_title (title=?)

$ sqlite3 data/m06.db "EXPLAIN QUERY PLAN SELECT id FROM task NOT INDEXED WHERE title = 'x';"
QUERY PLAN
`--SCAN task

$ sqlite3 data/m06.db "EXPLAIN QUERY PLAN SELECT id FROM task WHERE status = 'done' AND userId = 1;"
QUERY PLAN
`--SEARCH task USING COVERING INDEX Task_userId_status_idx (userId=? AND status=?)

$ sqlite3 data/m06.db "DROP INDEX task_title;"
```

The `NOT INDEXED` control keeps the index in place but plans a scan, so the change in plan is
attributable to the index rather than to anything else. The schema's real composite index is the one
the Task API filter uses. The scratch index is dropped again.

ERD:

```text
$ node check-erd.mjs
tables=4 entities=4 columns=18
ERD MATCHES SCHEMA: every table and column, PK and FK marker agrees
exit=0
```

Negative control: renaming `name` to `displayName` in two entities of the Mermaid block produced
`ERD DOES NOT MATCH SCHEMA` with four specific problems and exit 1, then passed again after restore.

- [x] Control returns exactly one row in both scripts.
- [x] All three attacks return data in the vulnerable script; the `UNION` row is forged.
- [x] Identical payloads return zero rows in the fixed script.
- [x] Both scripts exit 0 only when they proved their own claim.
- [x] `SCAN → SEARCH → SCAN (NOT INDEXED)` shown for one filter, plus the real index name.
- [x] ERD check reports the same table and column counts as the database and agrees on PK/FK.

**PASS**

---

## Findings

1. **Reference numbers are seed-specific.** With an independent seed, the reference blocks' digits do
   not recur: the transaction starts at 8 instead of 3, and the control address is not Ada. The
   reference was readable as an example, but four places could be mistaken for assertions. I added
   one sentence to each in `self-paced-learning.md` before this final run:
   - T1: your totals may differ; they must repeat.
   - T8: match before = after and inside ≠ before; 2 and 0 are absolute.
   - T9: six rows is the reference user count; every attack must return rows it did not ask for.
   - T10: Ada is the reference seed's control row.

2. **The plan demo needed an unindexed column, and this was already fixed.** Using `status` + `userId`
   would have planned as `SEARCH` before any new index, because the schema already declares
   `Task_userId_status_idx`. Exercise 5 step 6 uses `title`, which has no index; the run confirms
   `SCAN → SEARCH → SCAN`. No further change was needed.

3. **Default Node is not 24 on this machine.** `node --version` under the shell default prints
   `v26.13.0`. The material already tells the learner to switch using `task-api/.nvmrc`; with Node 24
   on `PATH`, both scripts behave as documented. Not a material defect.

4. **`EXPLAIN QUERY PLAN` text is version-specific.** `q21` records the plan on the version that
   recorded it. The material notes this in "Notes / limits"; a learner on another SQLite version
   records their own output and their gate stays consistent. Only cross-machine comparison is
   affected.

5. **Internal correction to the second solution.** The seed's comment said four NULL priorities and
   four NULL descriptions; the database has three and five. The comment was corrected to match the
   rows. The exercises never depended on the comment.

6. **Idempotence holds after failure.** Running `constraints.sql` twice leaves 24 tasks, 6 users, 0
   orphans and no scratch table both times. The transaction file leaves the database at 24 tasks,
   because it deletes the row it committed.

## Not validated

- The two prose stretches (join-flip explanations and DB-vs-application enforcement) are written
  reasoning, not commands. Every command-bearing stretch was run: the scratch `CHECK`, the FK with
  the pragma off, the dropped index, and the zero-row side of the joins.
- No integration with `task-api/` was attempted; M06 is SQL-only and `task-api/` stayed read-only.
- `data/m06.db` is generated and intentionally not committed.

## Result

All five exercises ran end to end in `self-paced-work/` against a database rebuilt from `schema.sql`
and `seed.sql`. The gate recorded 23 files and passed 23/23 twice from a fresh rebuild; the four
constraint errors, the transaction witnesses, the 3/3 → 0/3 injection flip, and the ERD match all
reproduced. The material is runnable as written from a clean folder. No blocking defects; the four
reference-wording fixes are the only changes stage 6 required.
