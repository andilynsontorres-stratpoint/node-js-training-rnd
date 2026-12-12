-- Prompt: Tasks owned by users who have at least one done task, by id.
-- Category: IN subquery. It returns a set, and the outer query tests membership.
SELECT "id", "title", "userId" FROM "Task" WHERE "userId" IN (SELECT "userId" FROM "Task" WHERE "status" = 'done') ORDER BY "id";
