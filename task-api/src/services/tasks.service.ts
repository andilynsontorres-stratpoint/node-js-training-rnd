import { prisma } from "../db.ts";
import { NotFoundError } from "../errors.ts";
import type { Prisma, Task } from "../generated/prisma/client.ts";
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from "../schemas/task.ts";

export interface ListTasksResult {
  data: Task[];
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

// Zod input -> Prisma persistence shape. The `satisfies` check is the
// compile-time guard that the request contract and the model stay aligned.
function toCreateData(input: CreateTaskInput): Prisma.TaskUncheckedCreateInput {
  const data = {
    title: input.title,
    description: input.description ?? null,
    status: input.status,
    dueDate: input.dueDate ? new Date(input.dueDate) : null,
    priority: input.priority ?? null,
    completedAt: input.status === "done" ? new Date() : null,
    userId: input.userId,
  } satisfies Prisma.TaskUncheckedCreateInput;

  return data;
}

function toUpdateData(
  input: UpdateTaskInput,
  existing: Pick<Task, "status">,
): Prisma.TaskUpdateInput {
  const data = {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.status !== undefined
      ? {
          status: input.status,
          completedAt:
            input.status === "done" && existing.status !== "done"
              ? new Date()
              : input.status !== "done" && existing.status === "done"
                ? null
                : undefined,
        }
      : {}),
    ...(input.dueDate !== undefined
      ? { dueDate: input.dueDate ? new Date(input.dueDate) : null }
      : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.userId !== undefined ? { user: { connect: { id: input.userId } } } : {}),
  } satisfies Prisma.TaskUpdateInput;

  return data;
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

export async function createTask(input: CreateTaskInput): Promise<Task> {
  return prisma.task.create({ data: toCreateData(input) });
}

export async function getTaskById(id: number): Promise<Task> {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) throw new NotFoundError("Task not found");
  return task;
}

export async function updateTask(id: number, input: UpdateTaskInput): Promise<Task> {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Task not found");

  return prisma.task.update({ where: { id }, data: toUpdateData(input, existing) });
}

export async function completeTask(id: number): Promise<Task> {
  // Reuse the existing transition so completedAt is set only on the first
  // transition to done and stays stable on repeat calls.
  return updateTask(id, { status: "done" });
}

export async function deleteTask(id: number): Promise<void> {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Task not found");
  await prisma.task.delete({ where: { id } });
}
