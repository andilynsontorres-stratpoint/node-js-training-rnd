import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import { BadRequestError } from "../errors.ts";

// Typed Zod boundary. Day 1 mounts this on body/params/query routes; raw
// req.body never reaches a service or Prisma.
export function validate(
  schema: ZodType,
  source: "body" | "params" | "query" = "body",
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(
        new BadRequestError(
          "Request validation failed",
          "VALIDATION_ERROR",
          result.error.issues.map((issue) => ({
            path: issue.path.join(".") || "(root)",
            message: issue.message,
          })),
        ),
      );
      return;
    }

    if (source === "query") {
      // Express 5 exposes req.query as a read-only getter: keep parsed data here.
      res.locals.validatedQuery = result.data;
    } else if (source === "params") {
      res.locals.validatedParams = result.data;
    } else {
      req.body = result.data;
    }
    next();
  };
}
