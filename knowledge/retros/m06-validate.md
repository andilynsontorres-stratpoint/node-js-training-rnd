# M06 Validate Retro

## Scope

- Module: M06 SQL Fundamentals with SQLite
- Build: `output/m06-sql-fundamentals-sqlite/build/` (hand-written SQL, no npm install)
- Validation run: 2026-12-11
- Sources checked: `modules/m06-sql-fundamentals-sqlite/brief.md` (Definition of done, Lab),
  `tasks.md` (Build/Verify), `output/README.md`, `knowledge/rules/build-to-teach-workflow.md`

## Acceptance criteria

| #   | Criterion                                                                                        | Result                                                                                                                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | At least 20 graded query exercises written                                                       | PASS — 22 (`queries/q01`–`q22`)                                                                                                                                                                                                                                         |
| 2   | Coverage: filtering, sorting, pagination, `INNER`/`LEFT` joins, `GROUP BY`/`HAVING`, ≥1 subquery | PASS — see coverage table in `build/queries/README.md`                                                                                                                                                                                                                  |
| 3   | Exercises actually run against the schema, output captured                                       | PASS — 23/23 via `./scripts/run-all.sh`, twice, incl. from a deleted `data/`                                                                                                                                                                                            |
| 4   | DDL creates the schema incl. the `task_tags` junction table                                      | PASS — 4 tables, composite PK, 3 FKs, 6 indexes                                                                                                                                                                                                                         |
| 5   | Schema seeded with SQL                                                                           | PASS — fixed-literal seed, `foreign_key_check` clean, deterministic across runs                                                                                                                                                                                         |
| 6   | At least one query inside an explicit transaction                                                | PASS — `transactions/01-transfer-and-rollback.sql`, `BEGIN`/`ROLLBACK`/`COMMIT` with witnesses                                                                                                                                                                          |
| 7   | Injection actually succeeds against the vulnerable query                                         | PASS — 3/3 payloads returned rows, incl. a forged user via `UNION`                                                                                                                                                                                                      |
| 8   | Parameterised fix actually blocks the same payloads                                              | PASS — 3/3 blocked, control still returns Ada                                                                                                                                                                                                                           |
| 9   | Mermaid ERD in the README matches the schema built                                               | PASS — mechanical compare, 4 entities / 18 columns, PK+FK markers agree                                                                                                                                                                                                 |
| 10  | PK vs FK, index purpose, 1:N vs M:N explainable from the material                                | PASS — `build/README.md` "The model" and "Indexes, and why each one exists"                                                                                                                                                                                             |
| 11  | `CHECK`/`DEFAULT`/`NOT NULL`/`UNIQUE`/FK behaviour demonstrated                                  | PASS — `examples/constraints-demo.sql`, real errors captured in `EVIDENCE.md` T11                                                                                                                                                                                       |
| 12  | Deliverable names the tables `users`/`tasks`/`tags`/`task_tags`                                  | PASS (approved deviation) — singular `User`/`Task`/`Tag` + `task_tags`, identical to the Prisma migration. SQLite identifiers are case-insensitive but plural is not a synonym, so this is a real difference; approved as plan decision #1 to prevent M07 schema drift. |

## Fixed during validation

- `build/README.md` claimed "five indexes"; the schema and `sqlite_master` show six. Corrected.
- `queries/q21` records `EXPLAIN QUERY PLAN` output, whose format changed across SQLite releases.
  A trainee on another version would see a bare `MISMATCH` with no clue why. Added the version
  note to `build/README.md` and `queries/README.md`, and a targeted hint in `scripts/run-all.sh`
  that fires only for q21. Verified by corrupting the `.expected` file (hint printed, exit 1) and
  restoring it (23/23).
- Plan step 5 required a `NOT INDEXED` contrast in the index exercise; it was missing. Added,
  re-recorded, re-verified. It is the control that proves the second plan changed _because of_
  the index.
- `EVIDENCE.md` T4 said "19 columns"; the structural dump compared 18 columns (27 rows = 18
  columns + 3 FKs + 6 indexes). Corrected.
- The ERD had only been checked by eye. Ran a one-off script that parses the Mermaid block and
  compares it to `pragma_table_info` / `pragma_foreign_key_list`; recorded as T13.

## Backlog

- [BACKLOG] `npm audit --audit-level=high` in `task-api/` fails on **1 critical** (transitive
  `cross-spawn@7.0.6`, GHSA-w3gc-668g-rf8f and siblings; Windows-only command injection) plus
  18 moderate. Not caused by M06 — M06 adds nothing under `task-api/` — and CI does not run
  `npm audit`, so no PR is blocked. Fix is a scoped `overrides: { "cross-spawn": "7.1.1" }` in
  `task-api/package.json`, following the precedent already set for `effect` in
  `knowledge/patterns/toolchain-constraints.md`, then re-run lint/format/build/test/audit.
  Recommend a separate chore PR rather than expanding M06's scope.
- [BACKLOG] Stage 5 (write-up) must explain **1:1** and **1NF–3NF**, and demonstrate
  `ALTER TABLE`, since the four-table Task API has no 1:1 relationship and the build never needs
  to alter a table. These are brief scope items, not Definition-of-done items, but they are
  currently covered nowhere.
- [BACKLOG] `injection/vulnerable.mjs` and `safe.mjs` hardcode the control value
  (`value !== "ada@example.com"`) to classify a payload as an attack. Derive it from
  `payloads.json` (first entry, or an explicit `control: true` flag) so editing the payload file
  cannot silently skew the verdict counts.
- [BACKLOG] `graphify` does not index `build/` at all and skips `.sql`/`.sh` — documented in
  `knowledge/patterns/knowledge-graph-coverage.md`. Re-check after a graphify version bump, and
  do not treat "no graph edges" as "no coupling" for module builds.
- [BACKLOG] Pre-existing uncommitted work in the tree was left untouched: root `.gitignore`
  (`+ .opencode/`, `+ opencode.json`) and `output/m05-express-task-api-v1/self-paced-work/`.

## Notes

- `npm run lint`, `format:check`, `build` and `test` all pass in `task-api/` (20/20 tests), so
  nothing adjacent to M06 regressed. `task-api/` was read-only for this module, confirmed with
  `git status --short -- task-api/`.
- The graph blast-radius check was available but thin: 24 nodes mention M06, none inside
  `build/`, and the only inbound edges are curriculum references (M07 brief, M10 brief, module
  README). No unexpected coupling, but the graph cannot see the code — the schema parity diff
  and `run-all.sh` are the real regression gates here.
- The database is a build artifact (`build/data/` git-ignored). Validation therefore started
  from a deleted `data/` directory, which is the strongest form of the check available.
