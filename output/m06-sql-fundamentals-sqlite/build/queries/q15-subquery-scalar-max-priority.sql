-- Q15 · The highest priority tasks
-- Category: subquery (scalar) · Difficulty: 2
-- Prompt: list tasks whose priority equals the highest priority in the table.
-- Why: a scalar subquery returns exactly one value and can be used anywhere a value can.
-- `WHERE priority = max(priority)` is a syntax error; this is the substitute. The inner query
-- runs once, not per row.
SELECT id, title, priority
FROM "Task"
WHERE priority = (SELECT max(priority) FROM "Task")
ORDER BY id;
