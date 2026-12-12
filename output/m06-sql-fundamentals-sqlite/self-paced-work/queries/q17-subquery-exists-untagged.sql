-- Prompt: Tasks with no tags at all, by id.
-- Category: NOT EXISTS. Unlike NOT IN it is not derailed by a NULL in the subquery.
SELECT t."id", t."title" FROM "Task" AS t WHERE NOT EXISTS (SELECT 1 FROM "task_tags" AS tt WHERE tt."task_id" = t."id") ORDER BY t."id";
