-- Prompt: Tasks with priority 4 or higher, highest first, id as tie-break.
-- Category: filtering and sorting on the same column. `>=` excludes NULL priorities on purpose.
SELECT "id", "title", "priority" FROM "Task" WHERE "priority" >= 4 ORDER BY "priority" DESC, "id";
