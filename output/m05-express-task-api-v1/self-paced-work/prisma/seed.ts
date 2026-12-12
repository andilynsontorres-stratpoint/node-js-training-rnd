import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { logger } from "../src/logger.ts";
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

  const task = await prisma.task.upsert({
    where: { id: 1 },
    update: {
      title: "Seed task",
      description: "Local scaffold data",
      status: "todo",
      userId: user.id,
    },
    create: {
      id: 1,
      title: "Seed task",
      description: "Local scaffold data",
      status: "todo",
      userId: user.id,
    },
  });

  await prisma.taskTag.upsert({
    where: { taskId_tagId: { taskId: task.id, tagId: tag.id } },
    update: {},
    create: { taskId: task.id, tagId: tag.id },
  });

  logger.info("Seed complete (idempotent)");
}

main()
  .catch((err: unknown) => {
    logger.error({ err }, "Seed failed");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
