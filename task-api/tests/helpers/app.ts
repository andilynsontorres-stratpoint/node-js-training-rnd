process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.DATABASE_URL ?? "file:./test.db";
process.env.LOG_LEVEL = process.env.LOG_LEVEL ?? "error";

import { createApp } from "../../src/app.ts";

export const app = createApp();
