-- Q03 · The three-valued logic trap
-- Category: filtering (NULL) · Difficulty: 2
-- Prompt: (a) list tasks with no priority; (b) show what `priority = NULL` actually returns.
-- Why: NULL means "unknown", so `priority = NULL` is unknown for every row and matches
-- nothing. IS NULL is the predicate that asks the question you actually mean. The second
-- result set is the evidence, not an assertion: zero rows, no error, no warning.
SELECT id, title, priority
FROM "Task"
WHERE priority IS NULL
ORDER BY id;

SELECT count(*) AS matched_by_equals_null
FROM "Task"
WHERE priority = NULL;
