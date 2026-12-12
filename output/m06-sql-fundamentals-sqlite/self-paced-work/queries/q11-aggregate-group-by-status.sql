-- Prompt: How many tasks per status? Status and count, alphabetical.
-- Category: GROUP BY. Grouping by the column you aggregate is the simplest case.
SELECT "status", count(*) AS task_count FROM "Task" GROUP BY "status" ORDER BY "status";
