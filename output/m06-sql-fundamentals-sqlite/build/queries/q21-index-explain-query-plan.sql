-- Q21 · What the query planner actually does
-- Category: index / EXPLAIN QUERY PLAN · Difficulty: 3
-- Prompt: compare the plan for the same filter with and without an index on (status, userId).
-- Why: SCAN means every row is examined; SEARCH ... USING INDEX means the index found the
-- rows. Patterns in a WHERE clause can also disable an index (a function call on the column,
-- a leading wildcard in LIKE), and EXPLAIN QUERY PLAN is how you find out instead of guessing.
--
-- The throwaway table exists because 24 seed rows are too few for the planner's choice to be
-- interesting. 500 rows is enough that the difference is visible, and it is created in a TEMP
-- table so it never pollutes the database the other exercises query.
CREATE TEMP TABLE perf_task (
    id     INTEGER PRIMARY KEY,
    status TEXT    NOT NULL,
    userId INTEGER NOT NULL,
    title  TEXT    NOT NULL
);

INSERT INTO perf_task (id, status, userId, title)
WITH RECURSIVE seq(i) AS (
    SELECT 1 UNION ALL SELECT i + 1 FROM seq WHERE i < 500
)
SELECT i,
       CASE i % 3 WHEN 0 THEN 'done' WHEN 1 THEN 'todo' ELSE 'in_progress' END,
       1 + (i % 5),
       'perf task ' || i
FROM seq;

.print '--- perf_task: no index on (status, userId) ---'
EXPLAIN QUERY PLAN
SELECT id, title FROM perf_task WHERE status = 'done' AND userId = 2;

CREATE INDEX perf_task_status_userId_idx ON perf_task (status, userId);

.print '--- perf_task: after CREATE INDEX perf_task_status_userId_idx ---'
EXPLAIN QUERY PLAN
SELECT id, title FROM perf_task WHERE status = 'done' AND userId = 2;

.print '--- perf_task: same query, index present but deliberately ignored (NOT INDEXED) ---'
EXPLAIN QUERY PLAN
SELECT id, title FROM perf_task NOT INDEXED WHERE status = 'done' AND userId = 2;

.print '--- Task: the real table already carries Task_userId_status_idx ---'
EXPLAIN QUERY PLAN
SELECT id, title FROM "Task" WHERE userId = 2 AND status = 'todo';
