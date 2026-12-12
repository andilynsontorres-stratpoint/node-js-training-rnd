-- Prompt: Which tasks have no description? id and title, by id.
-- Category: filtering for NULL. `= NULL` is never true; IS NULL is the predicate that works.
SELECT "id", "title" FROM "Task" WHERE "description" IS NULL ORDER BY "id";
