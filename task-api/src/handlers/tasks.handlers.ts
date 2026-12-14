import type { Request, Response } from "express";
import {
  createTaskSchema,
  listTasksQuerySchema,
  listTasksResponseSchema,
  taskParamsSchema,
  taskResponseSchema,
  updateTaskSchema,
} from "../schemas/task.ts";
import { validated } from "../middleware/validate.ts";
import {
  completeTask,
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from "../services/tasks.service.ts";

export async function listTasksHandler(req: Request, res: Response): Promise<void> {
  const query = validated(req, "query", listTasksQuerySchema);
  const result = await listTasks(query);
  res.status(200).json(listTasksResponseSchema.parse(result));
}

export async function createTaskHandler(req: Request, res: Response): Promise<void> {
  const input = validated(req, "body", createTaskSchema);
  const task = await createTask(input);
  res.status(201).json(taskResponseSchema.parse(task));
}

export async function getTaskHandler(req: Request, res: Response): Promise<void> {
  const { id } = validated(req, "params", taskParamsSchema);
  const task = await getTaskById(id);
  res.status(200).json(taskResponseSchema.parse(task));
}

export async function patchTaskHandler(req: Request, res: Response): Promise<void> {
  const { id } = validated(req, "params", taskParamsSchema);
  const input = validated(req, "body", updateTaskSchema);
  const task = await updateTask(id, input);
  res.status(200).json(taskResponseSchema.parse(task));
}

export async function completeTaskHandler(req: Request, res: Response): Promise<void> {
  const { id } = validated(req, "params", taskParamsSchema);
  const task = await completeTask(id);
  res.status(200).json(taskResponseSchema.parse(task));
}

export async function deleteTaskHandler(req: Request, res: Response): Promise<void> {
  const { id } = validated(req, "params", taskParamsSchema);
  await deleteTask(id);
  res.status(204).send();
}
