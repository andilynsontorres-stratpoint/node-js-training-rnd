-- Q08 · Done tasks with their tag names
-- Category: INNER JOIN (three tables) · Difficulty: 2
-- Prompt: for every done task, list its tags, one row per task/tag pair.
-- Why: tasks and tags have no direct foreign key, so the path is Task -> task_tags -> Tag.
-- The row count multiplies by tags per task: that is correct, and it is why you aggregate
-- later rather than count rows when you want a task count.
SELECT t.id AS task_id, t.title, tag.name AS tag
FROM "Task" AS t
INNER JOIN "task_tags" AS tt ON tt.task_id = t.id
INNER JOIN "Tag" AS tag ON tag.id = tt.tag_id
WHERE t.status = 'done'
ORDER BY t.id, tag.name;
