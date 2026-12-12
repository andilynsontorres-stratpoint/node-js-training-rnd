-- Expected to fail. This file proves the schema rejects bad data, one statement at a time.
PRAGMA foreign_keys = ON;

-- 1. NOT NULL: name is required.
INSERT INTO "User" ("id", "email", "name", "createdAt")
VALUES (7, 'new@example.com', NULL, '2026-01-01 00:00:00');

-- 2. UNIQUE: maria@example.com already exists.
INSERT INTO "User" ("id", "email", "name", "createdAt")
VALUES (7, 'maria@example.com', 'Copy', '2026-01-01 00:00:00');

-- 3. CHECK: a scratch table constrains status to the values the project accepts.
CREATE TABLE IF NOT EXISTS "scratch_status" ("status" TEXT NOT NULL CHECK ("status" IN ('todo', 'done')));
INSERT INTO "scratch_status" ("status") VALUES ('blocked');
DROP TABLE "scratch_status";

-- 4. FOREIGN KEY: user 999 does not exist.
INSERT INTO "Task" ("id", "title", "status", "userId", "createdAt", "updatedAt")
VALUES (98, 'Orphan task', 'todo', 999, '2026-01-01 00:00:00', '2026-01-01 00:00:00');

-- The same insert with the pragma off goes through, which is why the pragma is checked per connection.
PRAGMA foreign_keys = OFF;
INSERT INTO "Task" ("id", "title", "status", "userId", "createdAt", "updatedAt")
VALUES (98, 'Orphan task', 'todo', 999, '2026-01-01 00:00:00', '2026-01-01 00:00:00');
PRAGMA foreign_keys = ON;
DELETE FROM "Task" WHERE "id" = 98;

SELECT 'cleanup' AS stage, count(*) AS tasks FROM "Task";
SELECT 'orphans' AS stage, count(*) AS found FROM pragma_foreign_key_check;
