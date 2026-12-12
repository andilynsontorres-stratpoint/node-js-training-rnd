import { Router } from "express";
import {
  createTaskHandler,
  deleteTaskHandler,
  getTaskHandler,
  listTasksHandler,
  patchTaskHandler,
} from "../handlers/tasks.handlers.ts";
import { validate } from "../middleware/validate.ts";
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskParamsSchema,
  updateTaskSchema,
} from "../schemas/task.ts";

export const tasksRouter = Router();

tasksRouter.get("/", validate(listTasksQuerySchema, "query"), listTasksHandler);
tasksRouter.post("/", validate(createTaskSchema, "body"), createTaskHandler);
tasksRouter.get("/:id", validate(taskParamsSchema, "params"), getTaskHandler);
tasksRouter.patch(
  "/:id",
  validate(taskParamsSchema, "params"),
  validate(updateTaskSchema, "body"),
  patchTaskHandler,
);
tasksRouter.delete("/:id", validate(taskParamsSchema, "params"), deleteTaskHandler);
