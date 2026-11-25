import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { config } from "./config.ts";
import { PrismaClient } from "./generated/prisma/client.ts";

// One client, one driver adapter. Day 1 services use this singleton; Day 0
// routes never import it, so the app needs no database file to start.
const adapter = new PrismaBetterSqlite3({ url: config.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
