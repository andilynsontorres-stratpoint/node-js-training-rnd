import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { corsOrigins } from "./config.ts";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.ts";
import { httpLogger } from "./middleware/http-logger.ts";
import { requestId } from "./middleware/request-id.ts";
import { healthRouter } from "./routes/health.ts";

// Builds and exports the app; never calls listen(). Supertest calls this
// directly in tests, so no port is needed.
export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(requestId);
  app.use(httpLogger);
  app.use(helmet());
  app.use(cors({ origin: corsOrigins(), methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"] }));
  app.use(express.json({ limit: "100kb" }));

  // Day 0 mounts only the health endpoint. Day 1 mounts the API router behind
  // mockApiKey and validate; no placeholder routes are added here.
  app.use("/health", healthRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
