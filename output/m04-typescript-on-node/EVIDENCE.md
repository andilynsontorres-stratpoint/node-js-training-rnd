# M04 — Evidence log

Runtime: pinned Node **v24.22.3** (`.nvmrc` = `24`), npm 11.19.1. The machine default is
v26.13.0; every command below was run after `nvm use 24`. Build: `output/m04-typescript-on-node/build/`.

Failures are recorded, not hidden. E2 keeps the first `tsc --noEmit` run and its three errors,
because those errors are the module's "what tripped me up" material.

## E1 — Project setup (TypeScript 7, tsx, @types/node 24)

- when: 2026-12-09 · runtime: Node v24.22.3
- command: `npm install --no-fund`
- exit: 0
- output:

```
added 7 packages, and audited 8 packages in 29s

found 0 vulnerabilities
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
npm warn install-scripts
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
```

npm 11 blocks install scripts by default, so `tsx`'s esbuild binary was not built. Approved the
exact version (same pattern as `task-api/package.json` → `allowScripts`):

- command: `npm install-scripts approve esbuild && npm rebuild esbuild && npx tsx --version`
- exit: 0
- output:

```
Approved esbuild:
  added esbuild@0.28.2
rebuilt dependencies successfully
tsx v4.23.15
node v24.22.3
```

`package.json` now carries `"allowScripts": { "esbuild@0.28.2": true }`.

## E2 — Type gate: `tsc --noEmit`

- when: 2026-12-09 · runtime: Node v24.22.3
- command: `npm run typecheck`
- exit: 1 (first run — kept as evidence)
- output:

```
> m04-typescript-toolkit@1.0.0 typecheck
> tsc --noEmit

src/main.ts(35,28): error TS2345: Argument of type '{ title: string; userId: number; priority: number; }' is not assignable to parameter of type 'CreateTaskInput'.
  Property 'status' is missing in type '{ title: string; userId: number; priority: number; }' but required in type 'Omit<Task, "createdAt" | "id" | "updatedAt">'.
src/main.ts(44,29): error TS2345: Argument of type '{ title: string; userId: number; }' is not assignable to parameter of type 'CreateTaskInput'.
  Property 'status' is missing in type '{ title: string; userId: number; }' but required in type 'Omit<Task, "createdAt" | "id" | "updatedAt">'.
src/toolkit.ts(62,26): error TS2345: Argument of type 'AbortSignal | undefined' is not assignable to parameter of type 'AbortSignal'.
  Type 'undefined' is not assignable to type 'AbortSignal'.
EXIT:1
```

Two real type errors, two real lessons:

1. `Omit<Task, …> & { status?: TaskStatus }` does not make `status` optional — `Omit` still
   carries the required `status`, and an intersection with an optional property is still required.
   Fixed by also omitting `status` before re-declaring it optional.
2. Narrowing from `signal?.aborted` does not survive into the `setTimeout`/`onAbort` closures,
   because `signal` is a destructured (mutable) parameter. Fixed by binding it to a `const` once:
   `const` bindings keep their narrowing inside closures.

- command: `npm run typecheck` (after both fixes)
- exit: 0
- output:

```
> m04-typescript-toolkit@1.0.0 typecheck
> tsc --noEmit
```

## E3 — Toolkit self-checks via `tsx`

- when: 2026-12-09 · runtime: Node v24.22.3
- command: `npm run verify`
- exit: 0
- output:

```
> m04-typescript-toolkit@1.0.0 verify
> tsx src/checks.ts

✓ sleep resolves after the requested delay and rejects bad input
✓ sleep aborts promptly when its signal fires
✓ retry returns the first success after two failures
✓ retry exhausts, keeps the cause, and actually waited between attempts
✓ retry stops on abort during backoff
✓ withTimeout passes through work that beats the deadline
✓ withTimeout rejects a slow promise and absorbs its late rejection
✓ withTimeout honours an abort signal before the deadline
✓ mapLimit caps concurrency at 3 and preserves input order
✓ mapLimit serialises at limit 1 and handles empty input
✓ mapLimit rethrows the first failure without running the whole list
✓ mapLimit rejects even when the thrown value is undefined

All async toolkit self-checks passed.
EXIT:0
```

12/12 checks. The last one is the M02 sentinel bug pinned in TypeScript: a worker that throws
`undefined` still rejects instead of resolving with holes.

## E4 — Task domain demo via `tsx`

- when: 2026-12-09 · runtime: Node v24.22.3
- command: `npm start`
- exit: 0
- output (checks elided; see E3 for the full list):

```
All async toolkit self-checks passed.

Task domain demo
created #1 "Port the M02 toolkit" — not started
updated status: being worked on
blank title -> title must not be empty
```

`created` narrows on `ok`; the blank-title branch narrows on `!ok` and reads `.error` as a
`string` with no cast. `describeTaskStatus` is exhaustive over `TaskStatus` via `assertNever`.

## E5 — Native type stripping attempt on Node 24

- when: 2026-12-09 · runtime: Node v24.22.3
- command: `npm run strip` (= `node src/main.ts`)
- exit: 0
- output:

```
> m04-typescript-toolkit@1.0.0 strip
> node src/main.ts

✓ sleep resolves after the requested delay and rejects bad input
✓ sleep aborts promptly when its signal fires
✓ retry returns the first success after two failures
✓ retry exhausts, keeps the cause, and actually waited between attempts
✓ retry stops on abort during backoff
✓ withTimeout passes through work that beats the deadline
✓ withTimeout rejects a slow promise and absorbs its late rejection
✓ withTimeout honours an abort signal before the deadline
✓ mapLimit caps concurrency at 3 and preserves input order
✓ mapLimit serialises at limit 1 and handles empty input
✓ mapLimit rethrows the first failure without running the whole list
✓ mapLimit rejects even when the thrown value is undefined

All async toolkit self-checks passed.

Task domain demo
created #1 "Port the M02 toolkit" — not started
updated status: being worked on
blank title -> title must not be empty
```

What actually happened on Node 24.22.3: it ran, with no warning on stderr, and produced the same
output as `tsx`. It also proves the module's constraints, not that the two runners are equivalent:

- Type stripping needs erasable syntax only — no `enum`, no parameter properties, no `namespace`
  (that is why `TaskStatus` is a union and `erasableSyntaxOnly` is on).
- It resolves the real `.ts` specifiers (`./types.ts`, `./toolkit.ts`), which
  `allowImportingTsExtensions` already requires.
- It ignores `tsconfig.json` entirely: `strict`, `noUncheckedIndexedAccess`, `lib`, `types` and
  `noEmit` had no effect on this run. The file ran because it was already type-correct; the
  compiler was not consulted. `tsc --noEmit` remains the only type gate.
- `tsx` is still the course dev runner (watch mode, tsconfig-aware transpile); native stripping is
  a zero-install execution path, not a replacement for the type check on Node 24.

## E6 — Week-gate repo, PR and merged-main rerun

- when: 2026-12-09 · runtime: Node v24.22.3
- repo: https://github.com/andilynsontorres-stratpoint/m04-typescript-toolkit
- PR: https://github.com/andilynsontorres-stratpoint/m04-typescript-toolkit/pull/1 (merged as `244c703`)
- history:

```
*   244c703 Merge pull request #1 from andilynsontorres-stratpoint/feat/typescript-toolkit
|\
| * 5051303 test/docs: assert the ported toolkit and document the run modes
|/
* e7d522e feat: set up strict TypeScript project and port the async toolkit
```

Re-ran the gates from merged `main` (`244c703`) on a fresh `npm install`:

- command: `npm run typecheck` → exit 0
- command: `npm run verify` → exit 0, `All async toolkit self-checks passed.`
- command: `npm run strip` → exit 0, demo output intact
- note: npm 11 also warned about `fsevents@2.3.3` (an optional macOS watch dependency of
  `chokidar`); no script in this module uses watch mode, so it was left unapproved.

`output/m04-typescript-on-node/build/` is the mirror of merged `main`; `EVIDENCE.md` is module-only.
