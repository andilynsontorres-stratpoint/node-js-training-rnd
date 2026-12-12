-- Q20 · Tag cloud, including tags nobody uses
-- Category: many-to-many (LEFT JOIN aggregate) · Difficulty: 2
-- Prompt: list every tag with how many tasks use it, including unused tags.
-- Why: start from Tag and LEFT JOIN the junction — that is the only way a tag with zero uses
-- survives into the result. Compare with Q13, which starts from the junction and therefore
-- cannot show a zero. Same lesson as Q09, now across the M:N table.
SELECT tag.name, count(tt.task_id) AS task_count
FROM "Tag" AS tag
LEFT JOIN "task_tags" AS tt ON tt.tag_id = tag.id
GROUP BY tag.id, tag.name
ORDER BY task_count DESC, tag.name;
