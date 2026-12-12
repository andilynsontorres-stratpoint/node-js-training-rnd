-- Prompt: Tasks at the highest priority anyone has, by id.
-- Category: scalar subquery. It returns exactly one value for the outer WHERE to compare against.
SELECT "id", "title", "priority" FROM "Task" WHERE "priority" = (SELECT max("priority") FROM "Task") ORDER BY "id";
