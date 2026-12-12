# M06 — the 22 exercises

One file per exercise. Each file opens with the prompt, its category and why the query is
shaped the way it is; the query is the last thing in the file. The `.expected` file beside it
is the verbatim output of a real run, recorded with `scripts/run-all.sh --record`, so a
mismatch means either the query or the seed changed.

```sh
./scripts/run-all.sh            # verify all 23 files (22 exercises + 1 transaction)
./scripts/run-all.sh --record   # re-record expected output after an intentional change
```

Expected output was recorded on `sqlite3` 3.54.0. `EXPLAIN QUERY PLAN` output format is
version-specific, so `q21` is the only file that may differ on another SQLite release — check
`sqlite3 --version` and re-record rather than hand-editing the `.expected` file.

| #   | File                                   | Category                   | Difficulty | Prompt                                                      |
| --- | -------------------------------------- | -------------------------- | ---------- | ----------------------------------------------------------- |
| 01  | `q01-filter-todo.sql`                  | filtering                  | 1          | Every task still in `todo`, oldest id first                 |
| 02  | `q02-filter-overdue.sql`               | filtering (range)          | 2          | Tasks due before 2026-03-15 that are not done               |
| 03  | `q03-filter-null-priority.sql`         | filtering (NULL)           | 2          | Tasks with no priority, plus what `priority = NULL` returns |
| 04  | `q04-sort-null-due-date.sql`           | sorting                    | 1          | All tasks by due date, undated last                         |
| 05  | `q05-pagination-offset.sql`            | pagination (LIMIT/OFFSET)  | 2          | Page 3, five rows per page                                  |
| 06  | `q06-pagination-keyset.sql`            | pagination (keyset)        | 3          | The next five tasks after id 10                             |
| 07  | `q07-join-inner-tasks-users.sql`       | INNER JOIN                 | 1          | Every task with its owner                                   |
| 08  | `q08-join-inner-three-way.sql`         | INNER JOIN (three tables)  | 2          | Done tasks with their tag names                             |
| 09  | `q09-join-left-users-tasks.sql`        | LEFT JOIN                  | 2          | Everyone with task counts, including zero                   |
| 10  | `q10-join-left-tasks-tags.sql`         | LEFT JOIN                  | 3          | Tasks 20+ with tags, keeping the untagged ones              |
| 11  | `q11-aggregate-group-by-status.sql`    | GROUP BY                   | 1          | Task count per status                                       |
| 12  | `q12-aggregate-per-user.sql`           | GROUP BY + CASE            | 3          | Per-user totals and done counts                             |
| 13  | `q13-having-tags-used.sql`             | HAVING                     | 2          | Tags used by three or more tasks                            |
| 14  | `q14-having-users-done.sql`            | HAVING                     | 3          | Users with two or more done tasks                           |
| 15  | `q15-subquery-scalar-max-priority.sql` | subquery (scalar)          | 2          | Tasks at the maximum priority                               |
| 16  | `q16-subquery-in-urgent-owners.sql`    | subquery (IN)              | 2          | Who owns an urgent task                                     |
| 17  | `q17-subquery-exists-untagged.sql`     | subquery (NOT EXISTS)      | 3          | Tasks with no tags at all                                   |
| 18  | `q18-antijoin-not-in-null-trap.sql`    | anti-join                  | 3          | Users with no tasks, and the `NOT IN` NULL trap             |
| 19  | `q19-many-to-many-backend-done.sql`    | many-to-many               | 2          | Done tasks tagged `backend`, with owners                    |
| 20  | `q20-many-to-many-tag-cloud.sql`       | many-to-many (LEFT JOIN)   | 2          | Every tag with its use count, including zero                |
| 21  | `q21-index-explain-query-plan.sql`     | index / EXPLAIN QUERY PLAN | 3          | `SCAN` before an index, `SEARCH` after                      |
| 22  | `q22-subquery-correlated-latest.sql`   | subquery (correlated)      | 3          | Each user's most recent task                                |

## Coverage against the brief

| Required category            | Exercises                                                  |
| ---------------------------- | ---------------------------------------------------------- |
| Filtering                    | 01, 02, 03                                                 |
| Sorting                      | 04 (and every paginated query)                             |
| Pagination                   | 05 (LIMIT/OFFSET), 06 (keyset)                             |
| `INNER` join                 | 07, 08                                                     |
| `LEFT` join                  | 09, 10                                                     |
| Aggregates with `GROUP BY`   | 11, 12                                                     |
| `HAVING`                     | 13, 14                                                     |
| Subquery                     | 15 (scalar), 16 (`IN`), 17 (`NOT EXISTS`), 22 (correlated) |
| M:N through a junction table | 19, 20                                                     |
| Anti-join                    | 18                                                         |
| Index / `EXPLAIN QUERY PLAN` | 21                                                         |

The explicit transaction is not an exercise — the brief teaches it but keeps it out of the
graded list — so it lives one directory over: `transactions/01-transfer-and-rollback.sql`.
