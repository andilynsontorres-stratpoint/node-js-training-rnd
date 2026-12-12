-- Q01 · All tasks still in the todo state
-- Category: filtering · Difficulty: 1
-- Prompt: list every task whose status is 'todo', oldest id first.
-- Why: the simplest filter, and the shape the Task API list endpoint starts from.
SELECT id, title, status
FROM "Task"
WHERE status = 'todo'
ORDER BY id;
