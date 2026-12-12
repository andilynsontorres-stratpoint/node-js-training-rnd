-- M06 self-paced work — schema.
-- Four tables, 18 columns, three cascading foreign keys, six indexes.
-- Identifiers are quoted so the names stay case-exact.

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS "task_tags";
DROP TABLE IF EXISTS "Task";
DROP TABLE IF EXISTS "Tag";
DROP TABLE IF EXISTS "User";

CREATE TABLE "User" (
    "id"        INTEGER  NOT NULL PRIMARY KEY,
    "email"     TEXT     NOT NULL,
    "name"      TEXT     NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX "User_email_key" ON "User" ("email");

CREATE TABLE "Task" (
    "id"          INTEGER  NOT NULL PRIMARY KEY,
    "title"       TEXT     NOT NULL,
    "description" TEXT,
    "status"      TEXT     NOT NULL DEFAULT 'todo',
    "dueDate"     DATETIME,
    "priority"    INTEGER,
    "userId"      INTEGER  NOT NULL,
    "createdAt"   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"   DATETIME NOT NULL,
    CONSTRAINT "Task_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "Task_userId_idx"        ON "Task" ("userId");
CREATE INDEX "Task_status_idx"        ON "Task" ("status");
CREATE INDEX "Task_userId_status_idx" ON "Task" ("userId", "status");

CREATE TABLE "Tag" (
    "id"   INTEGER NOT NULL PRIMARY KEY,
    "name" TEXT    NOT NULL
);

CREATE UNIQUE INDEX "Tag_name_key" ON "Tag" ("name");

CREATE TABLE "task_tags" (
    "task_id"    INTEGER  NOT NULL,
    "tag_id"     INTEGER  NOT NULL,
    "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY ("task_id", "tag_id"),
    CONSTRAINT "task_tags_task_id_fkey"
        FOREIGN KEY ("task_id") REFERENCES "Task" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "task_tags_tag_id_fkey"
        FOREIGN KEY ("tag_id") REFERENCES "Tag" ("id")
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- The composite primary key already covers task_id; this covers the reverse lookup.
CREATE INDEX "task_tags_tag_id_idx" ON "task_tags" ("tag_id");
