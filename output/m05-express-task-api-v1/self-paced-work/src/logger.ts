import pino from "pino";
import { config } from "./config.ts";

// Structured logging only: no console.log anywhere in the application.
export const logger = pino({
  level: config.LOG_LEVEL,
  base: { service: "task-api" },
  redact: {
    paths: ["req.headers.authorization", "req.headers.x-api-key", "password"],
    censor: "[redacted]",
  },
});
