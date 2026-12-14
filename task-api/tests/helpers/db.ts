import { prisma } from "../../src/db.ts";

export { prisma };

export async function resetDatabase(): Promise<void> {
  // Order matters: junction table first, then dependents, then parents.
  await prisma.taskTag.deleteMany();
  await prisma.task.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.user.deleteMany();
  await prisma.user.create({ data: { id: 1, email: "test.user@example.test", name: "Test User" } });
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
