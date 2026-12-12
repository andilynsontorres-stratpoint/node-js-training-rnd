-- Prompt: Which tasks are done? Return id and title, smallest id first.
-- Category: filtering. WHERE narrows the rows before anything else; the id in ORDER BY makes ties impossible.
SELECT "id", "title" FROM "Task" WHERE "status" = 'done' ORDER BY "id";
