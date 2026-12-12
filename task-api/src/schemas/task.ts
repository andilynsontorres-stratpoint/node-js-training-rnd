import { z } from "zod";

// Zod is the request contract. Handlers/services receive only validated,
// inferred types from these schemas (never raw req.body / req.query).
export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);

const taskBaseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  status: taskStatusSchema,
  dueDate: z.iso.datetime().optional(),
  priority: z.number().int().min(0).max(5).optional(),
  userId: z.number().int().positive(),
});

export const createTaskSchema = taskBaseSchema.extend({
  status: taskStatusSchema.default("todo"),
  // Default keeps M05-style clients (Bruno v1 create body) working; v2 can still send userId.
  userId: z.number().int().positive().default(1),
});

export const updateTaskSchema = taskBaseSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided",
  });

export const taskParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const listTasksQuerySchema = z.object({
  status: taskStatusSchema.optional(),
  q: z.string().trim().min(1).max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(["createdAt", "title", "status", "priority", "dueDate"]).default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskParams = z.infer<typeof taskParamsSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
