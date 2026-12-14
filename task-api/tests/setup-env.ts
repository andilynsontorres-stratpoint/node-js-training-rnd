import { applyTestEnv } from "./helpers/env.ts";

// Runs before every test file (Jest setupFiles) so dotenv/config in src
// modules sees the test DB instead of the developer's .env.
applyTestEnv();
