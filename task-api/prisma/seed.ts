import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client.ts";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" });
const prisma = new PrismaClient({ adapter });

// Stable IDs + upserts make this safe to run repeatedly.
async function main(): Promise<void> {
  const user = await prisma.user.upsert({
    where: { id: 1 },
    update: { email: "seed.user@example.test", name: "Seed User" },
    create: { id: 1, email: "seed.user@example.test", name: "Seed User" },
  });

  const tag = await prisma.tag.upsert({
    where: { id: 1 },
    update: { name: "training" },
    create: { id: 1, name: "training" },
  });

  const tasks = [
    {
      id: 1,
      title: "Seed task",
      description: "Local scaffold data",
      status: "todo",
      priority: 2,
      dueDate: null,
      completedAt: null,
      userId: user.id,
    },
    {
      id: 2,
      title: "Write M07 migration notes",
      description: "Document migrate dev vs deploy",
      status: "in_progress",
      priority: 3,
      dueDate: new Date("2026-12-15T00:00:00.000Z"),
      completedAt: null,
      userId: user.id,
    },
    {
      id: 3,
      title: "Ship Task API v2",
      description: "Prisma-backed service layer",
      status: "done",
      priority: 1,
      dueDate: new Date("2026-12-10T00:00:00.000Z"),
      completedAt: new Date("2026-12-11T00:00:00.000Z"),
      userId: user.id,
    },
  ] as const;

  for (const task of tasks) {
    await prisma.task.upsert({
      where: { id: task.id },
      update: {
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        dueDate: task.dueDate,
        completedAt: task.completedAt,
        userId: task.userId,
      },
      create: task,
    });
  }

  await prisma.taskTag.upsert({
    where: { taskId_tagId: { taskId: 1, tagId: tag.id } },
    update: {},
    create: { taskId: 1, tagId: tag.id },
  });

  process.stdout.write("Seed complete (idempotent)\n");
}

main()
  .catch((err: unknown) => {
    process.stderr.write(`Seed failed: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
