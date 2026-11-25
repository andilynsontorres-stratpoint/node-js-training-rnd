# Day 0 validation retro

Date: 2026-11-25. Scope: backend-only Task API scaffold (user-approved deviation from the
Figma/UI-shell portions of `/scaffold`).

## Verification evidence

- `npm run build` (`tsc --noEmit`): exit 0, run twice (before and after the security override).
- `npm run lint`, `npm run format:check`: exit 0.
- `npm test`: 2 suites, 7 tests passed, ESM/Jest 30 + Supertest, in-band.
- `npm run db:generate`, `npm run db:deploy`, `npm run db:seed` (twice): exit 0; seed is idempotent.
- `npm run start` + `curl /health`: HTTP 200, `x-request-id`, helmet headers, CORS `vary: Origin`.
- `.husky/pre-commit` executed directly: lint-staged ran, exit 0; executable bit set.
- 30/30 direct dependencies match their exact `package-lock.json` versions.
- `npm audit --audit-level=high`: exit 0 after override (0 high / 0 critical).

## Issues found and fixed

- [FIX NOW → FIXED] `@prisma/config@7.10.1` pinned `effect@3.20.0`, carrying a high-severity ReDoS
  advisory (GHSA-7589-6fvf-x4pw, range <=3.22.0). Added an exact `overrides: { "effect": "3.22.5" }`
  resolved with `resolve_package_versions`; regenerate/build/test all still pass.
- [FIX NOW → FIXED] npm 11 blocked native install scripts on first install. Approved scripts are
  persisted in `task-api/package.json` under `allowScripts`, so a fresh `npm install` reproduces.
- [FIX NOW → FIXED] `typescript-eslint@8.74` peer-rejects TypeScript 7 (ERESOLVE). User approved
  dropping it; `tsc --noEmit` is the TypeScript gate and ESLint covers JS config files.

## Backlog (deferred, not blocking)

1. `npm audit` still reports 18 moderate advisories, all in Jest 30's dev-only toolchain
   (`glob` 9–14.0.1, `minimatch` 7–11.0.0, `test-exclude`, `babel-plugin-istanbul`, and transitive
   `@jest/*`). npm's only offered fix is a breaking downgrade to Jest 29, which violates the
   pinned Jest 30 decision (A2). No runtime app code is affected. Re-check after Jest 30.x patches.
2. Transitive deprecation warnings: `prebuild-install@7.1.3` and `glob@10.5.0`. No direct deprecated
   API is used; replacement requires major upgrades of dev tooling.
3. The local environment runs Node v26.13.0 while `.nvmrc`/`engines` pin 24 LTS per the arch doc.
   `npm install` emits EBADENGINE here; the scaffold itself builds and runs. Cohort machines must
   use Node 24 via a version manager.
4. Knowledge-graph blast-radius check was unavailable: neither `graphify-out/graph.json` nor
   `.codegraph/codegraph.db` exists in this repository.
5. ESLint does not lint `.ts` files (see fixed issue above). Revisit when a stable
   TypeScript-7-compatible linter is released.
