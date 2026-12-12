import { ZodError } from "zod";

export interface FieldDetail {
  path: string;
  message: string;
}

export interface ErrorBody {
  error: {
    code: string;
    message: string;
    details?: FieldDetail[];
    requestId: string;
  };
}

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: FieldDetail[];

  constructor(status: number, code: string, message: string, details?: FieldDetail[]) {
    super(message);
    this.name = new.target.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message = "Bad request", code = "BAD_REQUEST", details?: FieldDetail[]) {
    super(400, code, message, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(404, "NOT_FOUND", message);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource conflict") {
    super(409, "CONFLICT", message);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super(401, "UNAUTHORIZED", message);
  }
}

function prismaCode(err: unknown): string | undefined {
  if (typeof err !== "object" || err === null) return undefined;
  const name = (err as { constructor?: { name?: string } }).constructor?.name;
  if (name !== "PrismaClientKnownRequestError") return undefined;
  const code = (err as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}

// One mapping point for every error path: AppError, ZodError, Express JSON
// parsing, and the Prisma codes named in the architecture document.
export function toAppError(err: unknown): AppError {
  if (err instanceof AppError) return err;

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join(".") || "(root)",
      message: issue.message,
    }));
    return new BadRequestError("Request validation failed", "VALIDATION_ERROR", details);
  }

  if (err instanceof SyntaxError && "status" in err && err.status === 400) {
    return new BadRequestError("Malformed JSON body", "MALFORMED_JSON");
  }

  const code = prismaCode(err);
  if (code === "P2002") return new ConflictError("Resource already exists");
  if (code === "P2025") return new NotFoundError("Resource not found");
  if (code === "P2003") return new ConflictError("Related resource does not exist");

  return new AppError(500, "INTERNAL_ERROR", "Internal server error");
}
