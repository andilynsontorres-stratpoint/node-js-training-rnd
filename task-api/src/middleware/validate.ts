import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { output, ZodType } from "zod";
import { BadRequestError, toFieldDetails, type FieldDetail } from "../errors.ts";

export interface ValidateSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

export type ValidatedSource = keyof ValidateSchemas;

const SOURCES: readonly ValidatedSource[] = ["params", "query", "body"];

// Typed Zod boundary. Every supplied source is parsed in one pass, so a request
// with both an invalid :id and an invalid body reports both sets of details.
// Express 5 makes req.query read-only, so parsed values live on req.valid.
export function validate(schemas: ValidateSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed: Partial<Record<ValidatedSource, unknown>> = {};
    const details: FieldDetail[] = [];

    for (const source of SOURCES) {
      const schema = schemas[source];
      if (!schema) continue;

      const result = schema.safeParse(req[source]);
      if (result.success) {
        parsed[source] = result.data;
      } else {
        details.push(...toFieldDetails(result.error));
      }
    }

    if (details.length > 0) {
      next(new BadRequestError("Request validation failed", "VALIDATION_ERROR", details));
      return;
    }

    req.valid = parsed;
    next();
  };
}

// Reads a value the middleware already parsed. Passing the schema keeps the
// handler's input type tied to the exact contract the route declared, so
// renaming or changing a schema field fails `tsc --noEmit` in the handler.
export function validated<S extends ZodType>(
  req: Request,
  source: ValidatedSource,
  _schema: S,
): output<S> {
  return req.valid[source] as output<S>;
}
