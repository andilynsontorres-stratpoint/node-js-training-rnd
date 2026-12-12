-- M06 — what each constraint actually does when you break it.
--
-- This is a teaching file, not part of the schema: it is expected to fail statement by
-- statement. Read the error text — that text is the lesson. Nothing here changes the
-- database permanently: the failing inserts insert nothing, and the one row that does land is
-- dropped again at the end.
--
-- The canonical schema (db/01-schema.sql) deliberately has no CHECK on status, because the
-- PRD keeps the allowed values in Zod (task-api/src/schemas/task.ts). To show what a CHECK
-- would have done, the demo uses a scratch table, so the schema stays identical to the Prisma
-- migration that M07 will port.
--
-- Run: sqlite3 data/task-api.db < examples/constraints-demo.sql     (exit code is 1 on purpose)

PRAGMA foreign_keys = ON;

CREATE TABLE "constraint_demo" (
    "id"     INTEGER NOT NULL PRIMARY KEY,
    "email"  TEXT    NOT NULL UNIQUE,
    "status" TEXT    NOT NULL DEFAULT 'todo'
                     CHECK ("status" IN ('todo', 'in_progress', 'done'))
);

.print '--- 1. DEFAULT fills in a column you omit ---'
INSERT INTO "constraint_demo" ("id", "email") VALUES (1, 'one@example.com');
SELECT * FROM "constraint_demo";

.print '--- 2. NOT NULL rejects an explicit NULL ---'
INSERT INTO "constraint_demo" ("id", "email", "status") VALUES (2, NULL, 'todo');

.print '--- 3. UNIQUE rejects the second use of an email ---'
INSERT INTO "constraint_demo" ("id", "email") VALUES (3, 'one@example.com');

.print '--- 4. CHECK rejects a status outside the allowed set ---'
INSERT INTO "constraint_demo" ("id", "email", "status") VALUES (4, 'four@example.com', 'blocked');

.print '--- 5. FOREIGN KEY rejects a task for a user that does not exist ---'
INSERT INTO "Task" ("title", "status", "userId", "updatedAt")
VALUES ('orphan task', 'todo', 999, '2026-02-15 09:00:00');

.print '--- 6. the same insert succeeds with foreign_keys OFF, which is why the switch matters ---'
PRAGMA foreign_keys = OFF;
INSERT INTO "Task" ("id", "title", "status", "userId", "updatedAt")
VALUES (900, 'orphan task', 'todo', 999, '2026-02-15 09:00:00');
SELECT id, title, userId FROM "Task" WHERE id = 900;
PRAGMA foreign_keys = ON;

-- Clean up: remove the orphan the FK switch let through, then the scratch table.
DELETE FROM "Task" WHERE id = 900;
DROP TABLE "constraint_demo";

.print '--- cleanup done: the database is back to its seeded state ---'
SELECT count(*) AS tasks FROM "Task";
SELECT count(*) AS orphan_tasks FROM "Task" WHERE userId NOT IN (SELECT id FROM "User");
