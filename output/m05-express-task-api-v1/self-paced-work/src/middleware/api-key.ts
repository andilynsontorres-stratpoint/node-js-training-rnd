import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { config } from "../config.ts";
import { UnauthorizedError } from "../errors.ts";

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Day 0 mock only: no provider, no token, no credentials are checked against
// a store. Day 1 replaces this middleware with the real auth provider.
export const mockApiKey: RequestHandler = (req, res, next) => {
  const provided = req.header("x-api-key");
  if (!provided || !safeEqual(provided, config.MOCK_API_KEY)) {
    next(new UnauthorizedError("Invalid or missing API key"));
    return;
  }
  res.locals.mockAuth = { role: config.MOCK_ROLE };
  next();
};
