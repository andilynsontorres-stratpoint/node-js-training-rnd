export const TEST_DATABASE_URL = "file:./test.db";

export function applyTestEnv(): void {
  // Force the test database regardless of any .env value so suites never
  // touch dev.db. The app config reads process.env once at import time.
  process.env.NODE_ENV = "test";
  process.env.LOG_LEVEL = process.env.LOG_LEVEL ?? "error";
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.CORS_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:3000";
  process.env.MOCK_API_KEY = process.env.MOCK_API_KEY ?? "dev-mock-key";
  process.env.MOCK_ROLE = process.env.MOCK_ROLE ?? "admin";
  process.env.REQUEST_ID_HEADER = process.env.REQUEST_ID_HEADER ?? "x-request-id";
}
