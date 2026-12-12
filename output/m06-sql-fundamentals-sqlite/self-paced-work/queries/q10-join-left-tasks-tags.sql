-- Prompt: Tasks and their tag count, including untagged tasks, by task id.
-- Category: LEFT join from Task; count(tt.tag_id) is 0 when the join found nothing.
SELECT t."id", t."title", count(tt."tag_id") AS tag_count FROM "Task" AS t LEFT JOIN "task_tags" AS tt ON tt."task_id" = t."id" GROUP BY t."id", t."title" ORDER BY t."id";
