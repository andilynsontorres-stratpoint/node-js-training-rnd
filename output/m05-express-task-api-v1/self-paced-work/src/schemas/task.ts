import { z } from "zod";

// Zod is the request contract. These schemas and their inferred types are the
// Day 1 interface for handlers; no Day 0 route consumes them yet.
export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);

export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  status: taskStatusSchema.default("todo"),
  dueDate: z.iso.datetime().optional(),
  priority: z.number().int().min(0).max(5).optional(),
  userId: z.number().int().positive(),
});

export const updateTaskSchema = createTaskSchema.partial();

export const taskParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const listTasksQuerySchema = z.object({
  status: taskStatusSchema.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["createdAt", "title", "status"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskParams = z.infer<typeof taskParamsSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
