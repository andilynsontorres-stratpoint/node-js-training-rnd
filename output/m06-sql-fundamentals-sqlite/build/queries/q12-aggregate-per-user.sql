-- Q12 · Per-user totals with conditional aggregation
-- Category: aggregate (GROUP BY + CASE) · Difficulty: 3
-- Prompt: per user, show total tasks and how many are done, including users with none.
-- Why: sum(CASE WHEN ... THEN 1 ELSE 0 END) counts a subset without a second query, and
-- grouping on the LEFT side keeps the user with zero tasks in the result — an INNER JOIN
-- here would quietly drop Barbara and nobody would notice the report was wrong.
SELECT u.id AS user_id, u.name,
       count(t.id) AS total_tasks,
       sum(CASE WHEN t.status = 'done' THEN 1 ELSE 0 END) AS done_tasks
FROM "User" AS u
LEFT JOIN "Task" AS t ON t.userId = u.id
GROUP BY u.id, u.name
ORDER BY u.id;
