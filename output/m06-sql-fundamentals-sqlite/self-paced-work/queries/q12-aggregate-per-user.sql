-- Prompt: Per user: total tasks and done tasks, by user id.
-- Category: conditional aggregation. sum(CASE WHEN ...) counts only rows meeting the condition.
SELECT u."id", u."name", count(t."id") AS total, sum(CASE WHEN t."status" = 'done' THEN 1 ELSE 0 END) AS done FROM "User" AS u LEFT JOIN "Task" AS t ON t."userId" = u."id" GROUP BY u."id", u."name" ORDER BY u."id";
