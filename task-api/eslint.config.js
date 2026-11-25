import js from "@eslint/js";
import prettier from "eslint-config-prettier";

// TypeScript is gated by `tsc --noEmit` (arch decision A2). typescript-eslint
// cannot be used here: its latest stable release peer-requires TypeScript <6.1,
// while this stack pins TypeScript 7. ESLint therefore covers JS config files
// only; Prettier covers every text file.
export default [
  {
    ignores: ["node_modules/**", "src/generated/**", "coverage/**", "dist/**", "*.db"],
  },
  js.configs.recommended,
  prettier,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: 2025,
      sourceType: "module",
      globals: {
        process: "readonly",
        console: "readonly",
      },
    },
  },
];
