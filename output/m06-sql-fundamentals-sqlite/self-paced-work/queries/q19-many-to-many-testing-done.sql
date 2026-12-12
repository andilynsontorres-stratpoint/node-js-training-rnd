-- Prompt: Done tasks tagged 'testing', by id.
-- Category: many-to-many traversal. The junction is joined twice and the filter is on Tag.name.
SELECT t."id", t."title" FROM "Task" AS t INNER JOIN "task_tags" AS tt ON tt."task_id" = t."id" INNER JOIN "Tag" AS g ON g."id" = tt."tag_id" WHERE g."name" = 'testing' AND t."status" = 'done' ORDER BY t."id";
