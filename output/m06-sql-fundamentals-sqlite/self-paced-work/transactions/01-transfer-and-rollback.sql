-- Prompt: prove ROLLBACK discards work and COMMIT keeps it.
-- Category: explicit transaction. Every claim is a count printed at the moment it is true.
PRAGMA foreign_keys = ON;

SELECT 'before' AS stage, count(*) AS done FROM "Task" WHERE "status" = 'done';
BEGIN;
UPDATE "Task" SET "status" = 'done' WHERE "id" IN (5, 6);
SELECT 'inside' AS stage, count(*) AS done FROM "Task" WHERE "status" = 'done';
ROLLBACK;
SELECT 'after_rollback' AS stage, count(*) AS done FROM "Task" WHERE "status" = 'done';

BEGIN;
INSERT INTO "Task" ("id", "title", "status", "userId", "createdAt", "updatedAt")
VALUES (99, 'Transaction witness', 'todo', 1, '2026-04-10 09:00:00', '2026-04-10 09:00:00');
INSERT INTO "task_tags" ("task_id", "tag_id", "assignedAt") VALUES
    (99, 1, '2026-04-10 09:00:00'),
    (99, 2, '2026-04-10 09:00:00');
COMMIT;
SELECT 'committed' AS stage, t."id", t."title", count(tt."tag_id") AS tag_count
FROM "Task" AS t LEFT JOIN "task_tags" AS tt ON tt."task_id" = t."id"
WHERE t."id" = 99
GROUP BY t."id", t."title";

BEGIN;
DELETE FROM "Task" WHERE "id" = 99;
COMMIT;
SELECT 'after_delete' AS stage, count(*) AS tag_rows FROM "task_tags" WHERE "task_id" = 99;
