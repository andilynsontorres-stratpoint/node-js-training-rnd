-- Q18 · Two anti-joins and the NULL trap
-- Category: anti-join · Difficulty: 3
-- Prompt: (a) list users with no tasks via LEFT JOIN; (b) show what NOT IN does over a
-- nullable column, then repair it.
-- Why: `NOT IN (list containing NULL)` can never be true, because comparing anything with
-- NULL yields unknown. description is nullable, so the second query finds 0 users — not
-- because no row qualifies, but because the predicate is unknown for all of them. The third
-- query adds the IS NOT NULL filter and finds all 6, which proves the diagnosis.
SELECT u.id AS user_id, u.name
FROM "User" AS u
LEFT JOIN "Task" AS t ON t.userId = u.id
WHERE t.id IS NULL
ORDER BY u.id;

SELECT count(*) AS users_found_with_null_trap
FROM "User"
WHERE email NOT IN (SELECT description FROM "Task");

SELECT count(*) AS users_found_after_null_filter
FROM "User"
WHERE email NOT IN (SELECT description FROM "Task" WHERE description IS NOT NULL);
