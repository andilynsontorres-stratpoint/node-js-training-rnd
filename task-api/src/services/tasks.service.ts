import { prisma } from "../db.ts";
import { NotFoundError } from "../errors.ts";
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from "../schemas/task.ts";
import type { Prisma } from "../generated/prisma/client.ts";

export interface TaskRecord {
  id: number;
  title: string;
  description: string | null;
  status: string;
  dueDate: Date | null;
  priority: number | null;
  completedAt: Date | null;
  userId: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListTasksResult {
  data: TaskRecord[];
  meta: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    sort: ListTasksQuery["sort"];
    order: ListTasksQuery["order"];
  };
}

function whereFor(query: ListTasksQuery): Prisma.TaskWhereInput {
  const where: Prisma.TaskWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.q) {
    where.OR = [{ title: { contains: query.q } }, { description: { contains: query.q } }];
  }
  return where;
}

export async function listTasks(query: ListTasksQuery): Promise<ListTasksResult> {
  const where = whereFor(query);
  const { page, pageSize } = query;
  const [total, data] = await Promise.all([
    prisma.task.count({ where }),
    prisma.task.findMany({
      where,
      orderBy: { [query.sort]: query.order },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    data,
    meta: {
      page,
      pageSize,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
      sort: query.sort,
      order: query.order,
    },
  };
}

export async function createTask(input: CreateTaskInput): Promise<TaskRecord> {
  return prisma.task.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      status: input.status,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      priority: input.priority ?? null,
      completedAt: input.status === "done" ? new Date() : null,
      userId: input.userId,
    },
  });
}

export async function getTaskById(id: number): Promise<TaskRecord> {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw new NotFoundError("Task not found");
  return task;
}

export async function updateTask(id: number, input: UpdateTaskInput): Promise<TaskRecord> {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Task not found");

  const data: Prisma.TaskUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.status !== undefined) {
    data.status = input.status;
    if (input.status === "done" && existing.status !== "done") data.completedAt = new Date();
    if (input.status !== "done" && existing.status === "done") data.completedAt = null;
  }
  if (input.dueDate !== undefined) data.dueDate = input.dueDate ? new Date(input.dueDate) : null;
  if (input.priority !== undefined) data.priority = input.priority;
  if (input.userId !== undefined) data.user = { connect: { id: input.userId } };

  return prisma.task.update({ where: { id }, data });
}

export async function deleteTask(id: number): Promise<void> {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Task not found");
  await prisma.task.delete({ where: { id } });
}
