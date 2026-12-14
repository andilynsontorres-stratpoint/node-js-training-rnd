/** @type {import("jest").Config} */
export default {
  testEnvironment: "node",
  extensionsToTreatAsEsm: [".ts"],
  moduleFileExtensions: ["ts", "js", "json", "node"],
  // Handlers use real .ts specifiers (arch decision P2); strip them for Jest.
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.ts$": "$1",
  },
  transform: {
    "^.+\\.tsx?$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript" },
          target: "es2022",
        },
      },
    ],
  },
  setupFiles: ["<rootDir>/tests/setup-env.ts"],
  globalSetup: "<rootDir>/tests/global-setup.ts",
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
  testPathIgnorePatterns: ["<rootDir>/node_modules/", "<rootDir>/src/generated/"],
  clearMocks: true,
  collectCoverageFrom: [
    "src/routes/**/*.ts",
    "src/services/**/*.ts",
    "src/handlers/**/*.ts",
    "!src/generated/**",
  ],
  coverageReporters: ["text", "lcov"],
  coverageThreshold: {
    "./src/routes/": { statements: 80, branches: 80, functions: 80, lines: 80 },
    "./src/services/": { statements: 80, branches: 80, functions: 80, lines: 80 },
    "./src/handlers/": { statements: 80, branches: 80, functions: 80, lines: 80 },
  },
};
