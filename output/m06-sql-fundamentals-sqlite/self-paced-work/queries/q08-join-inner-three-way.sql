-- Prompt: Tasks tagged 'api', with task id, title and tag name, by task id.
-- Category: three-way INNER join through the junction table.
SELECT t."id", t."title", g."name" FROM "Task" AS t INNER JOIN "task_tags" AS tt ON tt."task_id" = t."id" INNER JOIN "Tag" AS g ON g."id" = tt."tag_id" WHERE g."name" = 'api' ORDER BY t."id";
