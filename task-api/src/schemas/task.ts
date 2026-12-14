import { z } from "zod";
import type { Prisma } from "../generated/prisma/client.ts";

// Zod is the request contract; Prisma types are the persistence contract.
// Every object below is strict, so unknown keys are rejected instead of being
// silently dropped before a handler or Prisma ever sees them.

const taskStatusSchema = z.enum(["todo", "in_progress", "done"], {
  error: 'Status must be one of "todo", "in_progress" or "done"',
});

const taskSortSchema = z.enum(["createdAt", "title", "status", "priority", "dueDate"]);
const sortOrderSchema = z.enum(["asc", "desc"]);

// One definition of a task field set. Create, update and response contracts are
// derived from it with .extend, .partial and .pick instead of being retyped.
const taskBaseSchema = z.strictObject({
  title: z
    .string({ error: "Title must be a string" })
    .trim()
    .min(1, { error: "Title cannot be empty" })
    .max(200, { error: "Title must be at most 200 characters" }),
  description: z
    .string({ error: "Description must be a string" })
    .trim()
    .max(2000, { error: "Description must be at most 2000 characters" })
    .optional(),
  status: taskStatusSchema,
  dueDate: z.iso.datetime({ error: "dueDate must be an ISO 8601 date-time" }).optional(),
  priority: z
    .number({ error: "Priority must be a number" })
    .int({ error: "Priority must be an integer" })
    .min(0, { error: "Priority must be at least 0" })
    .max(5, { error: "Priority must be at most 5" })
    .optional(),
  userId: z
    .number({ error: "userId must be a number" })
    .int({ error: "userId must be an integer" })
    .positive({ error: "userId must be a positive integer" }),
});

export const createTaskSchema = taskBaseSchema.extend({
  status: taskStatusSchema.default("todo"),
  // Default keeps M05-style clients (Bruno v1 create body) working.
  userId: taskBaseSchema.shape.userId.default(1),
});

export const updateTaskSchema = taskBaseSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    error: "At least one field must be provided",
  });

export const taskParamsSchema = z.strictObject({
  id: z.coerce
    .number({ error: "id must be a number" })
    .int({ error: "id must be an integer" })
    .positive({ error: "id must be a positive integer" }),
});

export const listTasksQuerySchema = z.strictObject({
  status: taskStatusSchema.optional(),
  q: z
    .string({ error: "q must be a string" })
    .trim()
    .min(1, { error: "q cannot be empty" })
    .max(100, { error: "q must be at most 100 characters" })
    .optional(),
  page: z.coerce
    .number({ error: "page must be a number" })
    .int({ error: "page must be an integer" })
    .positive({ error: "page must be at least 1" })
    .default(1),
  pageSize: z.coerce
    .number({ error: "pageSize must be a number" })
    .int({ error: "pageSize must be an integer" })
    .min(1, { error: "pageSize must be at least 1" })
    .max(100, { error: "pageSize must be at most 100" })
    .default(20),
  sort: taskSortSchema.default("createdAt"),
  order: sortOrderSchema.default("desc"),
});

// Persistence shape for outbound responses. z.date() keeps JSON output
// identical to the Prisma result (JSON.stringify serialises Date to ISO),
// while .pick() keeps internal columns out of the public contract.
const persistedTaskSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  description: z.string().nullable(),
  status: taskStatusSchema,
  dueDate: z.date().nullable(),
  priority: z.number().int().nullable(),
  completedAt: z.date().nullable(),
  userId: z.number().int().positive(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const taskResponseSchema = persistedTaskSchema.pick({
  id: true,
  title: true,
  description: true,
  status: true,
  dueDate: true,
  priority: true,
  completedAt: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const listTasksResponseSchema = z.object({
  data: z.array(taskResponseSchema),
  meta: z.object({
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
    sort: taskSortSchema,
    order: sortOrderSchema,
  }),
});

// Handler input types come from the schemas above and nowhere else.
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskParams = z.infer<typeof taskParamsSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
export type TaskResponse = z.infer<typeof taskResponseSchema>;
export type ListTasksResponse = z.infer<typeof listTasksResponseSchema>;

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

// Compile-time proof (checked by `tsc --noEmit`): each input type is exactly
// the schema output, and every request field maps to a real Prisma column.
type _CreateFromSchema = Expect<Equal<CreateTaskInput, z.output<typeof createTaskSchema>>>;
type _UpdateFromSchema = Expect<Equal<UpdateTaskInput, z.output<typeof updateTaskSchema>>>;
type _CreateKeysExistInPrisma = Expect<
  Equal<
    keyof CreateTaskInput,
    keyof Pick<
      Prisma.TaskUncheckedCreateInput,
      "title" | "description" | "status" | "dueDate" | "priority" | "userId"
    >
  >
>;
