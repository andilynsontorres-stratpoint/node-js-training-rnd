import { randomUUID } from "node:crypto";
import type { CreateTaskInput, Task, UpdateTaskInput } from "../types/task.ts";

let tasks: Task[] = [];

export function resetTasksStore(seed: Task[] = []): void {
  tasks = [...seed];
}

export function listTasks(): Task[] {
  return [...tasks];
}

export function createTask(input: CreateTaskInput): Task {
  const task: Task = {
    id: randomUUID(),
    title: input.title,
    ...(input.description !== undefined ? { description: input.description } : {}),
    status: input.status,
  };
  tasks.push(task);
  return task;
}

export function getTaskById(id: string): Task | undefined {
  return tasks.find((task) => task.id === id);
}

export function updateTask(id: string, input: UpdateTaskInput): Task | undefined {
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) return undefined;

  const current = tasks[index];
  if (!current) return undefined;
  const updated: Task = {
    id: current.id,
    title: input.title ?? current.title,
    status: input.status ?? current.status,
    ...(input.description !== undefined
      ? { description: input.description }
      : current.description !== undefined
        ? { description: current.description }
        : {}),
  };
  tasks[index] = updated;
  return updated;
}

export function deleteTask(id: string): boolean {
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) return false;
  tasks.splice(index, 1);
  return true;
}
