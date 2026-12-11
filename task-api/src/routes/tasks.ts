import { Router } from "express";
import {
  createTaskHandler,
  deleteTaskHandler,
  getTaskHandler,
  listTasksHandler,
  patchTaskHandler,
} from "../handlers/tasks.handlers.ts";

export const tasksRouter = Router();

tasksRouter.get("/", listTasksHandler);
tasksRouter.post("/", createTaskHandler);
tasksRouter.get("/:id", getTaskHandler);
tasksRouter.patch("/:id", patchTaskHandler);
tasksRouter.delete("/:id", deleteTaskHandler);
