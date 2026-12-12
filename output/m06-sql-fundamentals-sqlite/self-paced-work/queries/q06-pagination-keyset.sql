-- Prompt: The five tasks after id 18, by id.
-- Category: keyset pagination. It filters on the last key seen instead of counting rows.
SELECT "id", "title" FROM "Task" WHERE "id" > 18 ORDER BY "id" LIMIT 5;
