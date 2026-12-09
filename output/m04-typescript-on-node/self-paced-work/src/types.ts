export type TaskStatus = "todo" | "in_progress" | "done";

export type Task = {
  id: number;
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate?: string;
  priority?: number;
  userId: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateTaskInput = Omit<Task, "id" | "status" | "createdAt" | "updatedAt"> & {
  status?: TaskStatus;
};

export type UpdateTaskInput = Partial<
  Pick<Task, "title" | "description" | "status" | "dueDate" | "priority">
>;

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${String(value)}`);
}

export function describeTaskStatus(status: TaskStatus): string {
  switch (status) {
    case "todo":
      return "not started";
    case "in_progress":
      return "being worked on";
    case "done":
      return "finished";
    default:
      return assertNever(status);
  }
}
