-- Q06 · The same page without OFFSET
-- Category: pagination (keyset) · Difficulty: 3
-- Prompt: return the next five tasks after id 10, ordered by id.
-- Why: keyset pagination asks for rows after a value instead of counting past them. It stays
-- correct when rows are inserted or deleted between page loads, and it does not scan the
-- skipped rows. The cost is that the client must remember the last id, not a page number.
SELECT id, title
FROM "Task"
WHERE id > 10
ORDER BY id
LIMIT 5;
