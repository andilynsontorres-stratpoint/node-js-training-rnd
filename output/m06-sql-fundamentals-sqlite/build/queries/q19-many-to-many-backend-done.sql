-- Q19 · Everything tagged backend that is finished
-- Category: many-to-many · Difficulty: 2
-- Prompt: list done tasks tagged 'backend' with their owner.
-- Why: this walks the whole M:N path — Task -> task_tags -> Tag — and joins User for context.
-- The junction table is why Tag needed no column on Task, and why one task can hold many tags
-- without awkward comma-separated strings in a column.
SELECT t.id AS task_id, t.title, u.name AS owner
FROM "Task" AS t
INNER JOIN "task_tags" AS tt ON tt.task_id = t.id
INNER JOIN "Tag" AS tag ON tag.id = tt.tag_id
INNER JOIN "User" AS u ON u.id = t.userId
WHERE tag.name = 'backend' AND t.status = 'done'
ORDER BY t.id;
