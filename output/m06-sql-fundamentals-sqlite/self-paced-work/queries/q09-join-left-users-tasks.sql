-- Prompt: Users and their task count, including users with no tasks, by user id.
-- Category: LEFT join with aggregation. Starting from User is what lets Annie appear with 0.
SELECT u."id", u."name", count(t."id") AS task_count FROM "User" AS u LEFT JOIN "Task" AS t ON t."userId" = u."id" GROUP BY u."id", u."name" ORDER BY u."id";
