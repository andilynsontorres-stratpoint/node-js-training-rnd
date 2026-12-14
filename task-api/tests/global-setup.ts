import { execFileSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TEST_DATABASE_URL, applyTestEnv } from "./helpers/env.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function removeIfPresent(file: string): void {
  if (existsSync(file)) rmSync(file);
}

export default function globalSetup(): void {
  applyTestEnv();

  const dbPath = path.join(root, "test.db");
  for (const suffix of ["", "-journal", "-wal", "-shm"]) {
    removeIfPresent(`${dbPath}${suffix}`);
  }

  const prismaCli = path.join(root, "node_modules", "prisma", "build", "index.js");
  execFileSync(
    process.execPath,
    [prismaCli, "migrate", "deploy", "--config", "prisma7.config.ts"],
    {
      cwd: root,
      env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
      stdio: "inherit",
    },
  );
}
