import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7 keeps the datasource URL out of schema.prisma.
// A local default keeps generate/migrate working before a .env exists.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  },
});
