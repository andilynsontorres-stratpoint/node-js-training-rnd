-- Prompt: What does SQLite do for the task list's status + userId filter?
-- Category: EXPLAIN QUERY PLAN. SEARCH ... USING INDEX means the index narrowed the rows; SCAN means it read the table.
EXPLAIN QUERY PLAN SELECT "id" FROM "Task" WHERE "status" = 'done' AND "userId" = 1;
