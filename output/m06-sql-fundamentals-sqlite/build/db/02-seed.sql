-- M06 — seed data for the Task API schema.
--
-- Every value is a fixed literal: no CURRENT_TIMESTAMP, no random(). That is what makes
-- the 22 exercises' expected output stable enough to diff in CI and in a fresh folder.
--
-- Run through db/00-rebuild.sh, which turns on foreign keys first:
--   sqlite3 data/task-api.db -bail -cmd "PRAGMA foreign_keys = ON;" < db/02-seed.sql

PRAGMA foreign_keys = ON;

-- Idempotent: wipe in child-to-parent order so the file can be replayed on any database
-- this schema created. (00-rebuild.sh deletes the file instead; both routes work.)
DELETE FROM "task_tags";
DELETE FROM "Task";
DELETE FROM "Tag";
DELETE FROM "User";

-- Six users. Barbara owns no tasks at all — that row exists so the LEFT JOIN and
-- anti-join exercises have something to find. Without a gap like this, a LEFT JOIN and an
-- INNER JOIN return the same rows and the exercise teaches nothing.
INSERT INTO "User" ("id", "email", "name", "createdAt") VALUES
    (1, 'ada@example.com',       'Ada Lovelace',       '2026-01-05 09:00:00'),
    (2, 'grace@example.com',     'Grace Hopper',       '2026-01-05 09:05:00'),
    (3, 'alan@example.com',      'Alan Turing',        '2026-01-06 10:00:00'),
    (4, 'katherine@example.com', 'Katherine Johnson',  '2026-01-07 08:30:00'),
    (5, 'linus@example.com',     'Linus Torvalds',     '2026-01-08 11:15:00'),
    (6, 'barbara@example.com',   'Barbara Liskov',     '2026-01-09 14:00:00');

-- 24 tasks spread across 8 done / 5 in_progress / 11 todo, so aggregates have real
-- groups. Gaps are intentional: four tasks have no priority, four have no due date,
-- and tasks 22-24 carry no tags (for the LEFT JOIN and anti-join exercises).
INSERT INTO "Task"
    ("id", "title", "description", "status", "dueDate", "priority", "userId", "createdAt", "updatedAt")
VALUES
    (1,  'Pin Node.js 24 with .nvmrc',              'Install nvm, pin 24, verify npm',              'done',        '2026-02-10 17:00:00', 5,    1, '2026-02-01 09:00:00', '2026-02-09 16:20:00'),
    (2,  'Write ESM import boundary tests',         'Cover the package exports map',                'done',        '2026-02-12 12:00:00', 3,    1, '2026-02-01 09:30:00', '2026-02-11 10:05:00'),
    (3,  'Document async error handling',           'Event loop, rejection, unhandledRejection',    'in_progress', '2026-03-02 17:00:00', 2,    1, '2026-02-02 08:15:00', '2026-02-20 09:40:00'),
    (4,  'Replace console.log with pino',           'Structured logs, redact authorization',        'todo',        '2026-03-16 17:00:00', 1,    1, '2026-02-02 10:00:00', '2026-02-02 10:00:00'),
    (5,  'Add request ID middleware tests',         NULL,                                            'todo',        NULL,                  NULL, 1, '2026-02-03 11:20:00', '2026-02-03 11:20:00'),
    (6,  'Sketch the users/tasks ERD',              'Mermaid in the README',                        'done',        '2026-02-14 17:00:00', 4,    1, '2026-02-03 13:00:00', '2026-02-13 15:30:00'),
    (7,  'Triage flaky Jest suite',                 'Find the shared-state test',                   'todo',        '2026-04-01 17:00:00', 2,    1, '2026-02-04 09:10:00', '2026-02-04 09:10:00'),
    (8,  'Validate env vars at startup',            'Fail fast in config.ts',                       'done',        '2026-02-11 17:00:00', 5,    2, '2026-02-01 12:00:00', '2026-02-10 08:00:00'),
    (9,  'Add helmet and CORS config',              'Explicit CORS_ORIGIN only',                    'done',        '2026-02-13 17:00:00', 2,    2, '2026-02-02 09:45:00', '2026-02-12 14:10:00'),
    (10, 'Map Prisma errors to HTTP codes',         'P2002 to 409, P2025 to 404',                   'in_progress', '2026-03-09 17:00:00', 4,    2, '2026-02-05 10:30:00', '2026-02-24 11:00:00'),
    (11, 'Write the migrate deploy CI step',        'CI sets HUSKY=0',                              'todo',        '2026-03-20 17:00:00', 3,    2, '2026-02-05 11:00:00', '2026-02-05 11:00:00'),
    (12, 'Audit pagination query params',           NULL,                                            'todo',        NULL,                  NULL, 2, '2026-02-06 09:00:00', '2026-02-06 09:00:00'),
    (13, 'Run npm audit in CI',                     'Fail the build on high severity',              'in_progress', '2026-04-15 17:00:00', 1,    2, '2026-02-06 10:15:00', '2026-03-01 09:20:00'),
    (14, 'Design the task_tags junction',           'Composite primary key on (task_id, tag_id)',   'done',        '2026-02-12 17:00:00', 4,    3, '2026-02-01 14:00:00', '2026-02-11 16:45:00'),
    (15, 'Prove ON DELETE CASCADE',                 'Delete a task, count its tag rows',            'done',        '2026-02-14 12:00:00', 3,    3, '2026-02-02 14:30:00', '2026-02-13 09:15:00'),
    (16, 'Write 20 graded SQL exercises',           'Filtering, joins, aggregates, subqueries',     'in_progress', '2026-03-25 17:00:00', 5,    3, '2026-02-07 09:30:00', '2026-03-05 10:40:00'),
    (17, 'Explain EXPLAIN QUERY PLAN',              'SCAN vs SEARCH in the plan output',            'todo',        '2026-04-08 17:00:00', 2,    3, '2026-02-07 10:00:00', '2026-02-07 10:00:00'),
    (18, 'Build the SQL injection demo',            NULL,                                            'todo',        NULL,                  NULL, 3, '2026-02-08 08:00:00', '2026-02-08 08:00:00'),
    (19, 'Seed the database idempotently',          'Replayable seed, FK-safe delete order',        'done',        '2026-02-13 17:00:00', 4,    4, '2026-02-01 15:20:00', '2026-02-12 17:00:00'),
    (20, 'Model 1:N and M:N in Mermaid',            'Two relationships, one junction table',        'in_progress', '2026-03-11 17:00:00', 3,    4, '2026-02-03 09:00:00', '2026-02-26 13:30:00'),
    (21, 'Compare keyset vs OFFSET pagination',     'Why OFFSET drifts when rows are inserted',     'todo',        '2026-05-04 17:00:00', 5,    4, '2026-02-04 10:40:00', '2026-02-04 10:40:00'),
    (22, 'Draft the M06 write-up',                  NULL,                                            'todo',        NULL,                  1,    4, '2026-02-09 11:00:00', '2026-02-09 11:00:00'),
    (23, 'Review the SQL style guide',              'Keywords upper case, identifiers quoted',      'todo',        '2026-02-28 17:00:00', 0,    5, '2026-02-10 09:00:00', '2026-02-10 09:00:00'),
    (24, 'Sweep untagged tasks',                    NULL,                                            'todo',        '2026-06-01 17:00:00', NULL, 5, '2026-02-10 09:30:00', '2026-02-10 09:30:00');

-- Seven tags. frontend and devops are attached to nothing: the tag-cloud exercise needs
-- unused tags to show the difference between an INNER join and a LEFT join over Tag.
INSERT INTO "Tag" ("id", "name") VALUES
    (1, 'backend'),
    (2, 'frontend'),
    (3, 'urgent'),
    (4, 'docs'),
    (5, 'bug'),
    (6, 'research'),
    (7, 'devops');

-- 33 assignments. Tasks 22, 23 and 24 are deliberately absent.
INSERT INTO "task_tags" ("task_id", "tag_id", "assignedAt") VALUES
    (1, 1, '2026-02-01 09:05:00'),
    (1, 4, '2026-02-01 09:05:00'),
    (2, 1, '2026-02-01 09:35:00'),
    (2, 6, '2026-02-01 09:35:00'),
    (3, 4, '2026-02-02 08:20:00'),
    (4, 5, '2026-02-02 10:05:00'),
    (5, 1, '2026-02-03 11:25:00'),
    (5, 5, '2026-02-03 11:25:00'),
    (6, 4, '2026-02-03 13:05:00'),
    (7, 3, '2026-02-04 09:15:00'),
    (7, 5, '2026-02-04 09:15:00'),
    (8, 1, '2026-02-01 12:05:00'),
    (8, 6, '2026-02-01 12:05:00'),
    (9, 1, '2026-02-02 09:50:00'),
    (10, 1, '2026-02-05 10:35:00'),
    (10, 5, '2026-02-05 10:35:00'),
    (11, 1, '2026-02-05 11:05:00'),
    (11, 4, '2026-02-05 11:05:00'),
    (12, 5, '2026-02-06 09:05:00'),
    (13, 1, '2026-02-06 10:20:00'),
    (14, 1, '2026-02-01 14:05:00'),
    (14, 6, '2026-02-01 14:05:00'),
    (15, 1, '2026-02-02 14:35:00'),
    (16, 4, '2026-02-07 09:35:00'),
    (16, 6, '2026-02-07 09:35:00'),
    (17, 6, '2026-02-07 10:05:00'),
    (18, 1, '2026-02-08 08:05:00'),
    (18, 5, '2026-02-08 08:05:00'),
    (19, 1, '2026-02-01 15:25:00'),
    (19, 6, '2026-02-01 15:25:00'),
    (20, 4, '2026-02-03 09:05:00'),
    (21, 3, '2026-02-04 10:45:00');
