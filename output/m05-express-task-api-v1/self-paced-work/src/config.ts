import "dotenv/config";
import { envSchema, type Env } from "./schemas/env.ts";

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  process.stderr.write(`Invalid environment configuration: ${issues}\n`);
  process.exit(1);
}

export const config: Env = parsed.data;

export function corsOrigins(): string[] {
  return config.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}
