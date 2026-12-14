import "dotenv/config";
import { z } from "zod";
import { envSchema, type Env } from "./schemas/env.ts";

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // Fail fast before the server, database or logger read a half-valid config.
  process.stderr.write(`Invalid environment configuration:\n${z.prettifyError(parsed.error)}\n`);
  process.exit(1);
}

export const config: Env = parsed.data;

export function corsOrigins(): string[] {
  return config.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}
