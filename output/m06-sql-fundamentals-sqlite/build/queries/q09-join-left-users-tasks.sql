-- Q09 · Everyone, including people with no tasks
-- Category: LEFT JOIN · Difficulty: 2
-- Prompt: list every user with their task count, including users with zero tasks.
-- Why: LEFT JOIN keeps the left row even when no right row matches. count(t.id) counts
-- non-NULL ids, so the unmatched user reports 0 — count(*) would report 1, because the join
-- still produced one row made entirely of NULLs.
SELECT u.id AS user_id, u.name, count(t.id) AS task_count
FROM "User" AS u
LEFT JOIN "Task" AS t ON t.userId = u.id
GROUP BY u.id, u.name
ORDER BY task_count DESC, u.id;
