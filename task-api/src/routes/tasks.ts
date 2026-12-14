import { Router } from "express";
import {
  completeTaskHandler,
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

tasksRouter.get("/", validate({ query: listTasksQuerySchema }), listTasksHandler);
tasksRouter.post("/", validate({ body: createTaskSchema }), createTaskHandler);
tasksRouter.get("/:id", validate({ params: taskParamsSchema }), getTaskHandler);
tasksRouter.patch("/:id/complete", validate({ params: taskParamsSchema }), completeTaskHandler);
// Params and body validate together so one 400 reports every problem.
tasksRouter.patch(
  "/:id",
  validate({ params: taskParamsSchema, body: updateTaskSchema }),
  patchTaskHandler,
);
tasksRouter.delete("/:id", validate({ params: taskParamsSchema }), deleteTaskHandler);
