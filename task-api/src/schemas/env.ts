import { z } from "zod";

// Every untrusted environment value is parsed here, once, in config.ts.
// Unknown keys are ignored: process.env also contains the shell and CI
// environment, so a strict object would fail for unrelated variables.
export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"], {
      error: 'NODE_ENV must be "development", "test" or "production"',
    })
    .default("development"),
  PORT: z.coerce
    .number({ error: "PORT must be a number" })
    .int({ error: "PORT must be an integer" })
    .positive({ error: "PORT must be at least 1" })
    .max(65535, { error: "PORT must be at most 65535" })
    .default(3000),
  LOG_LEVEL: z
    .enum(["trace", "debug", "info", "warn", "error", "fatal"], {
      error: "LOG_LEVEL must be a pino level: trace, debug, info, warn, error or fatal",
    })
    .default("info"),
  DATABASE_URL: z
    .string({ error: "DATABASE_URL must be a string" })
    .min(1, { error: "DATABASE_URL cannot be empty" })
    .refine((value) => value.startsWith("file:"), {
      error: "DATABASE_URL must use the file: scheme for SQLite",
    })
    .default("file:./dev.db"),
  CORS_ORIGIN: z
    .string({ error: "CORS_ORIGIN must be a string" })
    .min(1, { error: "CORS_ORIGIN cannot be empty" })
    .refine(
      (value) =>
        value
          .split(",")
          .map((origin) => origin.trim())
          .filter(Boolean)
          .every((origin) => origin === "*" || z.url().safeParse(origin).success),
      { error: "CORS_ORIGIN must be a comma-separated list of URLs or *" },
    )
    .default("http://localhost:3000"),
  MOCK_API_KEY: z.string().min(1).default("dev-mock-key"),
  MOCK_ROLE: z.string().min(1).default("admin"),
  REQUEST_ID_HEADER: z.string().min(1).default("x-request-id"),
});

export type Env = z.infer<typeof envSchema>;
