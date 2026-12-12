-- Q07 · Tasks with their owner
-- Category: INNER JOIN · Difficulty: 1
-- Prompt: list task id, title and the owner's name for every task.
-- Why: an INNER JOIN keeps only rows that match on both sides. Every task has a NOT NULL
-- userId, so nothing is dropped here — Q10 shows the case where something can be.
SELECT t.id AS task_id, t.title, u.name AS owner
FROM "Task" AS t
INNER JOIN "User" AS u ON u.id = t.userId
ORDER BY t.id;
