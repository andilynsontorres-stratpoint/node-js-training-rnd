import type { Prisma } from "../../src/generated/prisma/client.ts";
import { prisma } from "../../src/db.ts";

let seq = 0;
const next = (): number => {
  seq += 1;
  return seq;
};

export async function createUser(
  overrides: Partial<Prisma.UserUncheckedCreateInput> = {},
): Promise<{ id: number; email: string; name: string }> {
  const n = next();
  return prisma.user.create({
    data: {
      email: `user${n}@example.test`,
      name: `User ${n}`,
      ...overrides,
    },
    select: { id: true, email: true, name: true },
  });
}

export async function createTask(
  overrides: Partial<Prisma.TaskUncheckedCreateInput> = {},
): Promise<{ id: number; title: string; status: string }> {
  const n = next();
  return prisma.task.create({
    data: {
      title: `Task ${n}`,
      status: "todo",
      userId: 1,
      ...overrides,
    },
    select: { id: true, title: true, status: true },
  });
}
