-- Q17 · Tasks with no tags at all
-- Category: subquery (correlated EXISTS) · Difficulty: 3
-- Prompt: list tasks that carry no tags.
-- Why: NOT EXISTS asks "is there no matching row", which is true for an untagged task and is
-- never affected by NULLs. The subquery references the outer row (t.id), so it runs per outer
-- row — that is what "correlated" means, and it is why the plan shows a repeated SEARCH.
SELECT t.id AS task_id, t.title
FROM "Task" AS t
WHERE NOT EXISTS (
    SELECT 1 FROM "task_tags" AS tt WHERE tt.task_id = t.id
)
ORDER BY t.id;
