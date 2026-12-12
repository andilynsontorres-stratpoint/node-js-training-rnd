-- M06 — Task API schema, hand-written.
--
-- This DDL is the M06 design. It is deliberately column-for-column identical to
-- task-api/prisma/migrations/20261125000000_init/migration.sql, because M07 ports this
-- design into Prisma and a difference here becomes a bad migration there.
--
-- Run it through db/00-rebuild.sh, or by hand:
--   sqlite3 data/task-api.db < db/01-schema.sql
--
-- PRAGMA foreign_keys is a PER-CONNECTION switch and SQLite defaults it to OFF.
-- Every connection that relies on ON DELETE CASCADE must turn it on itself; it is not
-- stored in the file. 00-rebuild.sh and scripts/run-all.sh both set it.

PRAGMA foreign_keys = ON;

-- Re-runnable: children before parents. Without this, a second run fails on the
-- existing tables and you end up debugging the schema instead of the query.
DROP TABLE IF EXISTS "task_tags";
DROP TABLE IF EXISTS "Task";
DROP TABLE IF EXISTS "Tag";
DROP TABLE IF EXISTS "User";

-- A user owns many tasks (1:N). email is the natural key clients use to look a user up.
CREATE TABLE "User" (
    "id"        INTEGER  NOT NULL PRIMARY KEY AUTOINCREMENT,
    "email"     TEXT     NOT NULL,
    "name"      TEXT     NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- status is TEXT on purpose: the PRD keeps the allowed values in Zod
-- (task-api/src/schemas/task.ts -> taskStatusSchema), not in the database.
-- examples/constraints-demo.sql shows how a CHECK would enforce it instead.
CREATE TABLE "Task" (
    "id"          INTEGER  NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title"       TEXT     NOT NULL,
    "description" TEXT,
    "status"      TEXT     NOT NULL DEFAULT 'todo',
    "dueDate"     DATETIME,
    "priority"    INTEGER,
    "userId"      INTEGER  NOT NULL,
    -- updatedAt has NO database default: Prisma's @updatedAt writes it. A raw INSERT
    -- therefore has to supply it, which is the first thing that surprises most people.
    "createdAt"   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"   DATETIME NOT NULL,
    CONSTRAINT "Task_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Tag" (
    "id"   INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT    NOT NULL
);

-- The junction table that makes tasks M:N with tags.
-- Composite primary key (task_id, tag_id) is what stops the same tag being attached to
-- the same task twice; it is a data rule, not something application code has to remember.
CREATE TABLE "task_tags" (
    "task_id"    INTEGER  NOT NULL,
    "tag_id"     INTEGER  NOT NULL,
    "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "task_tags_pkey" PRIMARY KEY ("task_id", "tag_id"),
    CONSTRAINT "task_tags_task_id_fkey"
        FOREIGN KEY ("task_id") REFERENCES "Task" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "task_tags_tag_id_fkey"
        FOREIGN KEY ("tag_id") REFERENCES "Tag" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- Uniqueness is declared as an index here, matching the Prisma migration.
CREATE UNIQUE INDEX "User_email_key" ON "User" ("email");
CREATE UNIQUE INDEX "Tag_name_key" ON "Tag" ("name");

-- Indexes exist to serve actual query shapes, not "just in case":
--   Task_userId_idx        — "my tasks" (filter by owner)
--   Task_status_idx        — "all todo tasks" (filter by status)
--   Task_userId_status_idx — "my todo tasks" (the Task API list endpoint's default shape)
--   task_tags_tag_id_idx   — "who uses this tag" (the composite PK already covers task_id)
CREATE INDEX "Task_userId_idx" ON "Task" ("userId");
CREATE INDEX "Task_status_idx" ON "Task" ("status");
CREATE INDEX "Task_userId_status_idx" ON "Task" ("userId", "status");
CREATE INDEX "task_tags_tag_id_idx" ON "task_tags" ("tag_id");
