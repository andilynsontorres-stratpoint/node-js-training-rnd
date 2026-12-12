import type { Task } from "../generated/prisma/client.ts";
import type {
  CreateTaskInput,
  ListTasksQuery,
  TaskParams,
  UpdateTaskInput,
} from "../schemas/task.ts";

export type { Task, CreateTaskInput, ListTasksQuery, TaskParams, UpdateTaskInput };

export interface ListTasksMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  sort: ListTasksQuery["sort"];
  order: ListTasksQuery["order"];
}

export interface ListTasksResponse {
  data: Task[];
  meta: ListTasksMeta;
}
