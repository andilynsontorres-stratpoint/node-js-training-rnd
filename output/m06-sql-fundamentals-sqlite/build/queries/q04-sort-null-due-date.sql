-- Q04 · Sort by due date, undated last
-- Category: sorting · Difficulty: 1
-- Prompt: order all tasks by due date, soonest first, with tasks that have no due date last.
-- Why: SQLite sorts NULL before every value by default, so an unadorned ORDER BY dueDate
-- puts the undated work first. NULLS LAST (SQLite 3.30+) states the intent; the portable
-- equivalent is `ORDER BY dueDate IS NULL, dueDate` because that expression sorts 0 before 1.
SELECT id, title, dueDate
FROM "Task"
ORDER BY dueDate NULLS LAST, id;
