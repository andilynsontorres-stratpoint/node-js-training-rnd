-- Prompt: Each user's most recently created task, by user id.
-- Category: correlated subquery. The inner max() is re-evaluated for each outer row.
SELECT u."id", u."name", t."title", t."createdAt" FROM "User" AS u INNER JOIN "Task" AS t ON t."userId" = u."id" WHERE t."createdAt" = (SELECT max(t2."createdAt") FROM "Task" AS t2 WHERE t2."userId" = u."id") ORDER BY u."id";
