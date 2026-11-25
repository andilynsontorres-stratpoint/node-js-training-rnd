import type { ErrorRequestHandler, RequestHandler } from "express";
import { toAppError, type ErrorBody } from "../errors.ts";
import { logger } from "../logger.ts";

export const notFoundHandler: RequestHandler = (req, res) => {
  const body: ErrorBody = {
    error: {
      code: "NOT_FOUND",
      message: "Route not found",
      requestId: String(res.locals.requestId ?? ""),
    },
  };
  res.status(404).json(body);
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const appError = toAppError(err);
  const requestId = String(res.locals.requestId ?? "");
  const body: ErrorBody = {
    error: {
      code: appError.code,
      message: appError.message,
      requestId,
    },
  };
  if (appError.details?.length) body.error.details = appError.details;

  // Log the stack server-side; never put it in the response, in any environment.
  const meta = { err, requestId, code: appError.code, method: req.method, path: req.originalUrl };
  if (appError.status >= 500) {
    logger.error(meta, "Unhandled error");
  } else {
    logger.warn(meta, "Request failed");
  }

  if (res.headersSent) return;
  res.status(appError.status).json(body);
};
