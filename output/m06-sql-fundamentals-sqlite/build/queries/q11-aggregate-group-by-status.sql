-- Q11 · How many tasks in each state
-- Category: aggregate (GROUP BY) · Difficulty: 1
-- Prompt: count tasks per status.
-- Why: GROUP BY collapses rows that share the grouping value; every other column in the
-- SELECT must be an aggregate or part of the group. Adding `title` here would be an error
-- in PostgreSQL and a silent arbitrary pick in SQLite, which is worse.
SELECT status, count(*) AS task_count
FROM "Task"
GROUP BY status
ORDER BY status;
