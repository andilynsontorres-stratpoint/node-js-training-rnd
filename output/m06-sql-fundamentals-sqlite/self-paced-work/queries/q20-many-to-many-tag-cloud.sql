-- Prompt: Every tag with how many tasks use it, busiest first, name as tie-break.
-- Category: LEFT join from Tag so the two unused tags still appear with 0.
SELECT g."name", count(tt."task_id") AS task_count FROM "Tag" AS g LEFT JOIN "task_tags" AS tt ON tt."tag_id" = g."id" GROUP BY g."id", g."name" ORDER BY task_count DESC, g."name";
