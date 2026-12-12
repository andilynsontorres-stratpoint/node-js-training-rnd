-- Prompt: Tasks whose priority is not among the done tasks' priorities — naive NOT IN first, then NOT EXISTS.
-- Category: the NOT NULL trap. The done set contains a NULL priority, so NOT IN returns nothing.
SELECT 'not_in' AS method, count(*) AS rows FROM "Task" WHERE "priority" NOT IN (SELECT "priority" FROM "Task" WHERE "status" = 'done');
SELECT 'not_exists' AS method, count(*) AS rows FROM "Task" AS t WHERE NOT EXISTS (SELECT 1 FROM "Task" AS d WHERE d."status" = 'done' AND d."priority" = t."priority");
