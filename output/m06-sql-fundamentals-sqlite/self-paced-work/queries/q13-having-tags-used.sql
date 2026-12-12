-- Prompt: Tags used on at least two tasks, most used first, name as tie-break.
-- Category: HAVING filters groups after aggregation; WHERE cannot see count(*).
SELECT g."name", count(tt."task_id") AS usage FROM "Tag" AS g INNER JOIN "task_tags" AS tt ON tt."tag_id" = g."id" GROUP BY g."id", g."name" HAVING count(tt."task_id") >= 2 ORDER BY usage DESC, g."name";
