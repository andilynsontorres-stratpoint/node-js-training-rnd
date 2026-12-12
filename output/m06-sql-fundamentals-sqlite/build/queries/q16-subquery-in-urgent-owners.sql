-- Q16 · Who owns an urgent task
-- Category: subquery (IN) · Difficulty: 2
-- Prompt: list users who own at least one task tagged 'urgent'.
-- Why: IN (subquery) answers "is this value in that set" without a join, so each user
-- appears once even if they own several urgent tasks. A join would return them once per
-- matching task and need DISTINCT to clean up.
SELECT u.id AS user_id, u.name
FROM "User" AS u
WHERE u.id IN (
    SELECT t.userId
    FROM "Task" AS t
    INNER JOIN "task_tags" AS tt ON tt.task_id = t.id
    INNER JOIN "Tag" AS tag ON tag.id = tt.tag_id
    WHERE tag.name = 'urgent'
)
ORDER BY u.id;
