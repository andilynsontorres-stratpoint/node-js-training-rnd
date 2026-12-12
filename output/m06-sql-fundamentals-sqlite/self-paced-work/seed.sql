-- M06 self-paced work — seed.
-- Every value is a literal, including timestamps, so two rebuilds report identical counts.
-- Shape on purpose: one user with no tasks (Annie), tasks with no tags (11, 22-24),
-- two unused tags (accessibility, performance), three NULL priorities, four NULL due dates,
-- and five NULL descriptions (which the NOT IN exercise depends on).

PRAGMA foreign_keys = ON;

INSERT INTO "User" ("id", "email", "name", "createdAt") VALUES
    (1, 'maria@example.com',    'Maria Mitchell',   '2026-01-02 09:00:00'),
    (2, 'emmy@example.com',     'Emmy Noether',     '2026-01-02 09:05:00'),
    (3, 'sophie@example.com',   'Sophie Germain',   '2026-01-02 09:10:00'),
    (4, 'hedy@example.com',     'Hedy Lamarr',      '2026-01-02 09:15:00'),
    (5, 'margaret@example.com', 'Margaret Hamilton','2026-01-02 09:20:00'),
    (6, 'annie@example.com',    'Annie Easley',     '2026-01-02 09:25:00');

INSERT INTO "Tag" ("id", "name") VALUES
    (1, 'api'),
    (2, 'ui'),
    (3, 'infra'),
    (4, 'testing'),
    (5, 'security'),
    (6, 'accessibility'),
    (7, 'performance');

INSERT INTO "Task"
    ("id", "title", "description", "status", "dueDate", "priority", "userId", "createdAt", "updatedAt")
VALUES
    (1,  'Add request-id middleware',        'Reuse the existing header.',            'done',        '2026-02-10 17:00:00', 5,    1, '2026-01-05 09:00:00', '2026-01-05 09:00:00'),
    (2,  'Wire helmet defaults',             NULL,                                    'done',        '2026-02-20 17:00:00', 3,    1, '2026-01-06 09:00:00', '2026-01-06 09:00:00'),
    (3,  'Document the error envelope',      'One shape for every failure.',          'done',        NULL,                  2,    1, '2026-01-07 09:00:00', '2026-01-07 09:00:00'),
    (4,  'Paginate the task list',           'Default 20, cap 100.',                  'in_progress', '2026-03-01 17:00:00', 4,    1, '2026-01-08 09:00:00', '2026-01-08 09:00:00'),
    (5,  'Draft the OpenAPI stub',           'Paths only, no schemas yet.',           'todo',        '2026-03-20 17:00:00', NULL, 1, '2026-01-09 09:00:00', '2026-01-09 09:00:00'),
    (6,  'Refresh the README quickstart',    NULL,                                    'todo',        '2026-04-01 17:00:00', 1,    1, '2026-01-10 09:00:00', '2026-01-10 09:00:00'),

    (7,  'Write the auth guard tests',       'Cover missing and malformed keys.',     'done',        '2026-02-15 17:00:00', 4,    2, '2026-01-11 09:00:00', '2026-01-11 09:00:00'),
    (8,  'Lock down CORS origins',           'No wildcard in production.',            'done',        '2026-02-25 17:00:00', 5,    2, '2026-01-12 09:00:00', '2026-01-12 09:00:00'),
    (9,  'Add structured log fields',        'requestId, userId, route.',             'in_progress', NULL,                  2,    2, '2026-01-13 09:00:00', '2026-01-13 09:00:00'),
    (10, 'Trim the Docker notes',            'No Docker in this stack; drop it.',     'todo',        '2026-03-05 17:00:00', 0,    2, '2026-01-14 09:00:00', '2026-01-14 09:00:00'),
    (11, 'Review the style guide',           NULL,                                    'todo',        '2026-03-25 17:00:00', 3,    2, '2026-01-15 09:00:00', '2026-01-15 09:00:00'),

    (12, 'Model the tag join table',         'Composite key, two cascades.',          'done',        '2026-02-18 17:00:00', NULL, 3, '2026-01-16 09:00:00', '2026-01-16 09:00:00'),
    (13, 'Prove the delete cascade',         'Insert, read, delete, count.',          'in_progress', '2026-03-10 17:00:00', 4,    3, '2026-01-17 09:00:00', '2026-01-17 09:00:00'),
    (14, 'Seed sample data',                 'Fixed literals, no clock calls.',       'todo',        '2026-03-28 17:00:00', 2,    3, '2026-01-18 09:00:00', '2026-01-18 09:00:00'),
    (15, 'Explain EXPLAIN QUERY PLAN',       'SCAN vs SEARCH, with a control.',       'todo',        NULL,                  1,    3, '2026-01-19 09:00:00', '2026-01-19 09:00:00'),
    (16, 'Benchmark the composite index',    'status + userId, one index.',           'done',        '2026-02-28 17:00:00', 5,    3, '2026-01-20 09:00:00', '2026-01-20 09:00:00'),

    (17, 'Audit the SQL injection demo',     'Interpolation vs binding.',             'in_progress', '2026-02-12 17:00:00', 3,    4, '2026-01-21 09:00:00', '2026-01-21 09:00:00'),
    (18, 'Add a keyset pagination example',  'Rows after an id, not a page number.',  'todo',        '2026-03-02 17:00:00', 2,    4, '2026-01-22 09:00:00', '2026-01-22 09:00:00'),
    (19, 'Write the transaction exercise',   'BEGIN, witness, ROLLBACK.',             'todo',        '2026-03-15 17:00:00', NULL, 4, '2026-01-23 09:00:00', '2026-01-23 09:00:00'),
    (20, 'Collect the M06 screenshots',      NULL,                                    'todo',        '2026-04-05 17:00:00', 1,    4, '2026-01-24 09:00:00', '2026-01-24 09:00:00'),

    (21, 'Fix the NULL sort order',          'NULLS LAST, stated on purpose.',        'done',        '2026-02-22 17:00:00', 5,    5, '2026-01-25 09:00:00', '2026-01-25 09:00:00'),
    (22, 'Compare join strategies',          'INNER keeps matches, LEFT keeps the row.','in_progress','2026-03-12 17:00:00', 4,    5, '2026-01-26 09:00:00', '2026-01-26 09:00:00'),
    (23, 'Sweep the untagged tasks',         NULL,                                    'todo',        NULL,                  2,    5, '2026-01-27 09:00:00', '2026-01-27 09:00:00'),
    (24, 'Write the retro notes',            'What tripped me up, verbatim.',         'todo',        '2026-03-30 17:00:00', 3,    5, '2026-01-28 09:00:00', '2026-01-28 09:00:00');

-- 32 assignments. Tasks 11 and 22-24 stay untagged; tags 6 and 7 stay unused.
INSERT INTO "task_tags" ("task_id", "tag_id", "assignedAt") VALUES
    (1, 1, '2026-02-01 08:00:00'), (2, 1, '2026-02-01 08:00:00'),
    (3, 1, '2026-02-01 08:00:00'), (4, 1, '2026-02-01 08:00:00'),
    (6, 1, '2026-02-01 08:00:00'), (7, 1, '2026-02-01 08:00:00'),
    (8, 1, '2026-02-01 08:00:00'), (12, 1, '2026-02-01 08:00:00'),
    (13, 1, '2026-02-01 08:00:00'), (17, 1, '2026-02-01 08:00:00'),
    (21, 1, '2026-02-01 08:00:00'),

    (1, 2, '2026-02-01 08:05:00'), (5, 2, '2026-02-01 08:05:00'),
    (9, 2, '2026-02-01 08:05:00'), (14, 2, '2026-02-01 08:05:00'),
    (15, 2, '2026-02-01 08:05:00'), (18, 2, '2026-02-01 08:05:00'),

    (2, 3, '2026-02-01 08:10:00'), (7, 3, '2026-02-01 08:10:00'),
    (10, 3, '2026-02-01 08:10:00'), (17, 3, '2026-02-01 08:10:00'),
    (20, 3, '2026-02-01 08:10:00'), (21, 3, '2026-02-01 08:10:00'),

    (7, 4, '2026-02-01 08:15:00'), (8, 4, '2026-02-01 08:15:00'),
    (12, 4, '2026-02-01 08:15:00'), (13, 4, '2026-02-01 08:15:00'),
    (16, 4, '2026-02-01 08:15:00'), (19, 4, '2026-02-01 08:15:00'),

    (8, 5, '2026-02-01 08:20:00'), (16, 5, '2026-02-01 08:20:00'),
    (21, 5, '2026-02-01 08:20:00');
