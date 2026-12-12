-- Q22 · Each user's most recent task
-- Category: subquery (correlated) · Difficulty: 3
-- Prompt: for each user with tasks, show the task they created most recently.
-- Why: the correlated subquery finds the max createdAt per user, and the outer WHERE keeps
-- the row that equals it. A GROUP BY alone cannot answer this: it can give you max(createdAt),
-- but not the title or status of the row that holds that value. Getting the other columns
-- would need a second join back to Task.
SELECT u.id AS user_id, u.name, t.id AS task_id, t.title, t.createdAt
FROM "User" AS u
INNER JOIN "Task" AS t ON t.userId = u.id
WHERE t.createdAt = (
    SELECT max(t2.createdAt) FROM "Task" AS t2 WHERE t2.userId = u.id
)
ORDER BY u.id;
