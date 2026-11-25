# Toolchain constraints discovered during Day 0

These are constraints, not preferences. Re-check before upgrading anything.

## TypeScript 7 and linting

`typescript-eslint@8.74.0` (latest stable) declares `peer typescript >=4.8.4 <6.1.0`. Installing it
alongside the pinned `typescript@7.0.2` fails with `ERESOLVE`; no v9 exists. Do not use
`--legacy-peer-deps` to force it. Gate TypeScript with `tsc --noEmit` and run ESLint on JS config
files only.

## Prisma 7 and npm 11 install scripts

npm 11 blocks install scripts by default. `npm install-scripts approve <pkg>` writes exact
`pkg@version` entries to `allowScripts` in `package.json`, making the approval reproducible from a
fresh clone. Keep those entries; do not replace them with `dangerously-allow-all-scripts`.

## High-severity advisory in Prisma 7's config dependency

`@prisma/config@7.10.1` pins `effect@3.20.0`, which is affected by GHSA-7589-6fvf-x4pw
(`<=3.22.0`). An exact `overrides: { "effect": "3.22.5" }` (resolved via MCP, same major) removes
the high advisories without downgrading Prisma. Verify with `npm audit --audit-level=high`,
`npm run db:generate`, `npm run build` and `npm test` after any change.

## Express 5 / Node ESM interop

- `pino-http@11` is CommonJS with both `module.exports = factory` and `module.exports.default`.
  Under `module: NodeNext`, `import pinoHttpModule from "pino-http"` yields the namespace, so call
  `pinoHttpModule.default({...})`.
- The Prisma adapter export is `PrismaBetterSqlite3` (lowercase `l` in `Sqlite`).
- Express 5's `req.query` is a read-only getter: `validate(schema, "query")` stores parsed data in
  `res.locals.validatedQuery` instead of assigning to `req.query`.

## Husky in a subdirectory

Husky v9 cannot find `.git` when run from `task-api/`. Keep `.husky/` at the git root and use
`"prepare": "cd .. && husky"`; the root hook runs `cd task-api && npx lint-staged`. CI sets
`HUSKY=0`.
