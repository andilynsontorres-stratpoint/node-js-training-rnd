-- M06 — one query inside an explicit transaction.
--
-- No exercise in the brief forces a transaction, but the M10 capstone's business rule needs
-- one, so this file proves both halves of the contract: ROLLBACK discards work, COMMIT keeps
-- it. Every step prints its own witness count, so the claim is checked, not asserted.
--
-- PRAGMA foreign_keys is set here because the delete in step 3 relies on ON DELETE CASCADE,
-- and that switch is per-connection. Without it the cascade silently does nothing.

PRAGMA foreign_keys = ON;

-- Step 1 — ROLLBACK: mark all of Ada's unfinished work done, look at it, then abandon it.
.print '--- step 1: BEGIN, update, ROLLBACK ---'
BEGIN;
UPDATE "Task" SET status = 'done' WHERE userId = 1 AND status <> 'done';
SELECT count(*) AS user_1_done_inside_txn
FROM "Task" WHERE userId = 1 AND status = 'done';
ROLLBACK;
SELECT count(*) AS user_1_done_after_rollback
FROM "Task" WHERE userId = 1 AND status = 'done';

-- Step 2 — COMMIT: insert a task and two tag assignments as one unit of work.
-- Fixed id and timestamps so re-running the file produces identical output.
.print '--- step 2: BEGIN, insert task + tags, COMMIT ---'
BEGIN;
INSERT INTO "Task"
    ("id", "title", "description", "status", "dueDate", "priority", "userId", "createdAt", "updatedAt")
VALUES
    (25, 'Demonstrate a committed transaction', 'Inserted inside BEGIN ... COMMIT',
     'todo', '2026-07-01 17:00:00', 2, 1, '2026-02-15 09:00:00', '2026-02-15 09:00:00');
INSERT INTO "task_tags" ("task_id", "tag_id", "assignedAt") VALUES
    (25, 1, '2026-02-15 09:00:00'),
    (25, 6, '2026-02-15 09:00:00');
COMMIT;
SELECT t.id AS task_id, t.title, count(tt.tag_id) AS tag_count
FROM "Task" AS t
LEFT JOIN "task_tags" AS tt ON tt.task_id = t.id
WHERE t.id = 25
GROUP BY t.id, t.title;

-- Step 3 — undo step 2 so this file can be replayed, and watch the cascade do its work.
-- In a real application you would not reverse a commit; this exists because the file is an
-- exercise that must produce the same output every time it runs.
.print '--- step 3: BEGIN, DELETE task 25, COMMIT (cascade) ---'
BEGIN;
DELETE FROM "Task" WHERE id = 25;
COMMIT;
SELECT count(*) AS task_tags_rows_left_for_25
FROM "task_tags" WHERE task_id = 25;
