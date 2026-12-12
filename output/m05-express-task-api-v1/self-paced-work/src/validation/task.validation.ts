import { BadRequestError, type FieldDetail } from "../errors.ts";
import {
  TASK_STATUSES,
  type CreateTaskInput,
  type TaskStatus,
  type UpdateTaskInput,
} from "../types/task.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalid(details: FieldDetail[]): never {
  throw new BadRequestError("Request validation failed", "VALIDATION_ERROR", details);
}

function expectObject(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    invalid([{ path: "(root)", message: "Request body must be a JSON object" }]);
  }
  return value;
}

function parseTitle(value: unknown, path: string, required: true): string;
function parseTitle(value: unknown, path: string, required: false): string | undefined;
function parseTitle(value: unknown, path: string, required: boolean): string | undefined {
  if (value === undefined) {
    if (required) invalid([{ path, message: "Required" }]);
    return undefined;
  }
  if (typeof value !== "string") {
    invalid([{ path, message: "Must be a string" }]);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    invalid([{ path, message: "Must not be empty" }]);
  }
  return trimmed;
}

function parseDescription(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    invalid([{ path, message: "Must be a string" }]);
  }
  return value;
}

function parseStatus(value: unknown, path: string, required: true): TaskStatus;
function parseStatus(value: unknown, path: string, required: false): TaskStatus | undefined;
function parseStatus(value: unknown, path: string, required: boolean): TaskStatus | undefined {
  if (value === undefined) {
    if (required) return "todo";
    return undefined;
  }
  if (typeof value !== "string" || !TASK_STATUSES.includes(value as TaskStatus)) {
    invalid([{ path, message: `Must be one of: ${TASK_STATUSES.join(", ")}` }]);
  }
  return value as TaskStatus;
}

function unknownKeyDetails(
  body: Record<string, unknown>,
  allowed: readonly string[],
): FieldDetail[] {
  const details: FieldDetail[] = [];
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) {
      details.push({ path: key, message: "Unknown field" });
    }
  }
  return details;
}

export function parseCreateTaskBody(value: unknown): CreateTaskInput {
  const body = expectObject(value);
  const details: FieldDetail[] = unknownKeyDetails(body, ["title", "description", "status"]);
  // Collect field-level errors in a stable order.
  if (body.title === undefined) details.push({ path: "title", message: "Required" });
  else if (typeof body.title !== "string")
    details.push({ path: "title", message: "Must be a string" });
  else if (body.title.trim().length === 0)
    details.push({ path: "title", message: "Must not be empty" });

  if (body.description !== undefined && typeof body.description !== "string") {
    details.push({ path: "description", message: "Must be a string" });
  }

  if (
    body.status !== undefined &&
    (typeof body.status !== "string" || !TASK_STATUSES.includes(body.status as TaskStatus))
  ) {
    details.push({ path: "status", message: `Must be one of: ${TASK_STATUSES.join(", ")}` });
  }

  if (details.length > 0) invalid(details);

  const input: CreateTaskInput = {
    title: (body.title as string).trim(),
    status: parseStatus(body.status, "status", true),
  };
  if (body.description !== undefined) input.description = body.description as string;
  return input;
}

export function parseUpdateTaskBody(value: unknown): UpdateTaskInput {
  const body = expectObject(value);
  const details: FieldDetail[] = unknownKeyDetails(body, ["title", "description", "status"]);
  if (body.title !== undefined) {
    if (typeof body.title !== "string")
      details.push({ path: "title", message: "Must be a string" });
    else if (body.title.trim().length === 0)
      details.push({ path: "title", message: "Must not be empty" });
  }
  if (body.description !== undefined && typeof body.description !== "string") {
    details.push({ path: "description", message: "Must be a string" });
  }
  if (
    body.status !== undefined &&
    (typeof body.status !== "string" || !TASK_STATUSES.includes(body.status as TaskStatus))
  ) {
    details.push({ path: "status", message: `Must be one of: ${TASK_STATUSES.join(", ")}` });
  }

  if (details.length > 0) invalid(details);

  const input: UpdateTaskInput = {};
  if (body.title !== undefined) input.title = (body.title as string).trim();
  if (body.description !== undefined) input.description = body.description as string;
  if (body.status !== undefined) input.status = body.status as TaskStatus;

  if (Object.keys(input).length === 0) {
    invalid([{ path: "(root)", message: "At least one field must be provided" }]);
  }
  return input;
}

export function parseTaskId(value: unknown): string {
  // Express route params are strings; keep a small defensive check.
  if (typeof value !== "string" || value.trim().length === 0) {
    invalid([{ path: "id", message: "Task id is required" }]);
  }
  const id = value.trim();
  // Basic UUID shape check (accepts UUIDv4-style ids we generate). Keeps error clear.
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(id)) {
    invalid([{ path: "id", message: "Task id must be a valid UUID" }]);
  }
  return id;
}
