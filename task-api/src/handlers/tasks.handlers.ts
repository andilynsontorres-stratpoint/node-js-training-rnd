import type { Request, Response } from "express";
import type {
  CreateTaskInput,
  ListTasksQuery,
  TaskParams,
  UpdateTaskInput,
} from "../schemas/task.ts";
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from "../services/tasks.service.ts";

export async function listTasksHandler(_req: Request, res: Response): Promise<void> {
  const query = res.locals.validatedQuery as ListTasksQuery;
  const result = await listTasks(query);
  res.status(200).json(result);
}

export async function createTaskHandler(
  req: Request<unknown, unknown, CreateTaskInput>,
  res: Response,
): Promise<void> {
  const task = await createTask(req.body);
  res.status(201).json(task);
}

export async function getTaskHandler(_req: Request, res: Response): Promise<void> {
  const { id } = res.locals.validatedParams as TaskParams;
  const task = await getTaskById(id);
  res.status(200).json(task);
}

export async function patchTaskHandler(
  req: Request<unknown, unknown, UpdateTaskInput>,
  res: Response,
): Promise<void> {
  const { id } = res.locals.validatedParams as TaskParams;
  const task = await updateTask(id, req.body);
  res.status(200).json(task);
}

export async function deleteTaskHandler(_req: Request, res: Response): Promise<void> {
  const { id } = res.locals.validatedParams as TaskParams;
  await deleteTask(id);
  res.status(204).send();
}
