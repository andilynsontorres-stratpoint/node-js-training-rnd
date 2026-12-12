-- Prompt: Page 2, five tasks per page, id order.
-- Category: pagination with LIMIT/OFFSET. OFFSET counts rows skipped, so page 2 starts at the sixth row.
SELECT "id", "title" FROM "Task" ORDER BY "id" LIMIT 5 OFFSET 5;
