-- Q13 · Tags used by three or more tasks
-- Category: HAVING · Difficulty: 2
-- Prompt: list tags attached to at least three tasks, most used first.
-- Why: WHERE filters rows before grouping; HAVING filters groups after aggregation.
-- `WHERE count(*) >= 3` is a syntax error for exactly this reason. Only tags that appear in
-- task_tags can appear here at all — Q20 is the version that can show a zero.
SELECT tag.name, count(*) AS task_count
FROM "Tag" AS tag
INNER JOIN "task_tags" AS tt ON tt.tag_id = tag.id
GROUP BY tag.id, tag.name
HAVING count(*) >= 3
ORDER BY task_count DESC, tag.name;
