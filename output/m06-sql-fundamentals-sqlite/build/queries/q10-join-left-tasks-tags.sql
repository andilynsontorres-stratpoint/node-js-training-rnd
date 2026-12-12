-- Q10 · Tasks with no tags, seen through a LEFT JOIN
-- Category: LEFT JOIN · Difficulty: 3
-- Prompt: for tasks 20 and above, list each tag, keeping tasks that have none.
-- Why: two LEFT JOINs in a row keep the task even when the tag is missing entirely, and the
-- NULL in the tag column is the marker. Filtering on that column in WHERE (`tag.name = ...`)
-- would silently turn this back into an INNER JOIN and lose the untagged rows.
SELECT t.id AS task_id, t.title, tag.name AS tag
FROM "Task" AS t
LEFT JOIN "task_tags" AS tt ON tt.task_id = t.id
LEFT JOIN "Tag" AS tag ON tag.id = tt.tag_id
WHERE t.id >= 20
ORDER BY t.id, tag.name;
