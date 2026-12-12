import { randomUUID } from "node:crypto";
import type { ServerResponse } from "node:http";
import pinoHttpModule from "pino-http";
import { logger } from "../logger.ts";

// pino-http is CommonJS. Under NodeNext ESM the default import is the module
// namespace; its .default member is the callable factory at runtime too.
const pinoHttp = pinoHttpModule.default;

type LocalsResponse = ServerResponse & { locals?: Record<string, unknown> };

export const httpLogger = pinoHttp({
  logger,
  genReqId: (_req, res) => {
    const id = (res as LocalsResponse).locals?.requestId;
    return typeof id === "string" ? id : randomUUID();
  },
});
