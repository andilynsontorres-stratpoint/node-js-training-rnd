-- Prompt: All tasks by due date, undated last, id as tie-break.
-- Category: sorting with NULL placement. NULLS LAST is explicit so the order does not depend on a default.
SELECT "id", "title", "dueDate" FROM "Task" ORDER BY "dueDate" ASC NULLS LAST, "id";
