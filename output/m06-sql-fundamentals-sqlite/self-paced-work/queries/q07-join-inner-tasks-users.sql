-- Prompt: Every task with its owner's name, by task id.
-- Category: INNER join. A task with no matching user would disappear; the foreign key forbids that.
SELECT t."id", t."title", u."name" FROM "Task" AS t INNER JOIN "User" AS u ON u."id" = t."userId" ORDER BY t."id";
