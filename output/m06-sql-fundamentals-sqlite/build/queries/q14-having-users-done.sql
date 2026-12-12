-- Q14 · People who have finished at least two tasks
-- Category: HAVING · Difficulty: 3
-- Prompt: list users with two or more done tasks, most done first.
-- Why: the status filter belongs in WHERE (it filters rows), the count threshold belongs in
-- HAVING (it filters groups). Moving the status test into HAVING still returns rows, which is
-- what makes the mistake hard to spot — the numbers are just wrong.
SELECT u.id AS user_id, u.name, count(*) AS done_tasks
FROM "User" AS u
INNER JOIN "Task" AS t ON t.userId = u.id
WHERE t.status = 'done'
GROUP BY u.id, u.name
HAVING count(*) >= 2
ORDER BY done_tasks DESC, u.id;
