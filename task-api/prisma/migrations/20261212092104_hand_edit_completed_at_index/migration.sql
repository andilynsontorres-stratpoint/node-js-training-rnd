-- Hand-edited migration (--create-only): add a partial index for open tasks.
-- Prisma generates full indexes from @@index, but this partial index (only rows
-- where completedAt IS NULL) is a manual SQLite optimization for common "open tasks"
-- queries. This demonstrates --create-only + hand-editing SQL safely.
CREATE INDEX "Task_open_completedAt_null_idx" ON "Task"("status", "createdAt") WHERE "completedAt" IS NULL;
