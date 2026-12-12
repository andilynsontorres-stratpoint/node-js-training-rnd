-- Q02 · Work that is late
-- Category: filtering (range) · Difficulty: 2
-- Prompt: list tasks due before 2026-03-15 that are not done, soonest first.
-- Why: two predicates and a date comparison. Text dates in 'YYYY-MM-DD HH:MM:SS' order
-- correctly with < and > as long as the format is fixed-width — which is why the seed uses
-- exactly that format and never a locale-dependent one.
SELECT id, title, dueDate, status
FROM "Task"
WHERE dueDate IS NOT NULL
  AND dueDate < '2026-03-15 00:00:00'
  AND status <> 'done'
ORDER BY dueDate, id;
