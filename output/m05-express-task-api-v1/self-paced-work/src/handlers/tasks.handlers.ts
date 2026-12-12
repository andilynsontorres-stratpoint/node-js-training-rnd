import type { Request, Response } from "express";
import { NotFoundError } from "../errors.ts";
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from "../store/tasks.store.ts";
import type { CreateTaskInput, Task, UpdateTaskInput } from "../types/task.ts";
import {
  parseCreateTaskBody,
  parseTaskId,
  parseUpdateTaskBody,
} from "../validation/task.validation.ts";

type TaskParams = { id: string };

export function listTasksHandler(_req: Request, res: Response<{ data: Task[] }>): void {
  res.status(200).json({ data: listTasks() });
}

export function createTaskHandler(req: Request<unknown, Task, unknown>, res: Response<Task>): void {
  const input: CreateTaskInput = parseCreateTaskBody(req.body);
  const task = createTask(input);
  res.status(201).json(task);
}

export function getTaskHandler(req: Request<TaskParams>, res: Response<Task>): void {
  const id = parseTaskId(req.params.id);
  const task = getTaskById(id);
  if (!task) {
    throw new NotFoundError("Task not found");
  }
  res.status(200).json(task);
}

export function patchTaskHandler(
  req: Request<TaskParams, Task, unknown>,
  res: Response<Task>,
): void {
  const id = parseTaskId(req.params.id);
  const input: UpdateTaskInput = parseUpdateTaskBody(req.body);
  const task = updateTask(id, input);
  if (!task) {
    throw new NotFoundError("Task not found");
  }
  res.status(200).json(task);
}

export function deleteTaskHandler(req: Request<TaskParams>, res: Response): void {
  const id = parseTaskId(req.params.id);
  const deleted = deleteTask(id);
  if (!deleted) {
    throw new NotFoundError("Task not found");
  }
  res.status(204).send();
}
