-- Prompt: Users with at least two done tasks, by user id.
-- Category: HAVING on a conditional aggregate. The filter applies to the group, not to individual rows.
SELECT u."id", u."name", sum(CASE WHEN t."status" = 'done' THEN 1 ELSE 0 END) AS done FROM "User" AS u INNER JOIN "Task" AS t ON t."userId" = u."id" GROUP BY u."id", u."name" HAVING sum(CASE WHEN t."status" = 'done' THEN 1 ELSE 0 END) >= 2 ORDER BY u."id";
