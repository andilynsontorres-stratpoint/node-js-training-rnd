import { z } from "zod";

// Every untrusted environment value is parsed here, once, in config.ts.
export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().max(65535).default(3000),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
  DATABASE_URL: z.string().min(1).default("file:./dev.db"),
  CORS_ORIGIN: z.string().min(1).default("http://localhost:3000"),
  MOCK_API_KEY: z.string().min(1).default("dev-mock-key"),
  MOCK_ROLE: z.string().min(1).default("admin"),
  REQUEST_ID_HEADER: z.string().min(1).default("x-request-id"),
});

export type Env = z.infer<typeof envSchema>;
