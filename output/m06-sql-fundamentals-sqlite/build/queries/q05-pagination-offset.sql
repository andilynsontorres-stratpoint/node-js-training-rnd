-- Q05 · Page 3 of a list, five per page
-- Category: pagination (LIMIT/OFFSET) · Difficulty: 2
-- Prompt: return the third page of tasks ordered by id, 5 rows per page.
-- Why: OFFSET skips rows by counting them, so the database still walks everything it skips —
-- it gets slower the deeper you page. Note the ORDER BY: without one, "page 3" is not a
-- defined set of rows at all.
SELECT id, title
FROM "Task"
ORDER BY id
LIMIT 5 OFFSET 10;
