# M04 validate retro — TypeScript toolkit + Task domain types

Date: 2026-12-09 · Stage: M04 TypeScript Basics & TypeScript on Node.js · Repo: [andilynsontorres-stratpoint/m04-typescript-toolkit](https://github.com/andilynsontorres-stratpoint/m04-typescript-toolkit)

## Criteria outcome

All M04 Definition-of-done items pass on merged `main` (`244c703`, [PR #1](https://github.com/andilynsontorres-stratpoint/m04-typescript-toolkit/pull/1)): `npm run typecheck` (`tsc --noEmit`) exits 0 under a strict config (`strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `moduleResolution: NodeNext`, `noEmit`); `npm run verify` reports **12/12** `node:assert` self-checks on Node v24.22.3; the toolkit runs via `tsx`; and `node src/main.ts` (native type stripping) was attempted on Node 24.22.3 and **ran successfully** with the same output as `tsx` (erasable-only syntax + real `.ts` specifiers; `tsconfig.json` is ignored by the Node runner, so `tsc` remains the type gate). The deliverable is present: `sleep`, `retry<T>`, `withTimeout<T>`, `mapLimit<T, R>`, plus `Task`/`CreateTaskInput`/`UpdateTaskInput`/`Result<T, E>`.

## Fixed during apply (before validate)

- **`CreateTaskInput` made `status` required by accident.** `Omit<Task, "id" | "createdAt" | "updatedAt"> & { status?: TaskStatus }` leaves the original required `status` in place; an intersection with an optional property does not relax it. Fixed by omitting `status` before re-declaring it optional (`Omit<..., "status" | ...> & { status?: TaskStatus }`). Caught by `tsc --noEmit` (E2).
- **Destructured `signal` lost narrowing inside closures.** `signal?.aborted` narrowed at the call site, but `signal` is a mutable destructured parameter so TS cannot keep that narrowing inside `setTimeout`/`onAbort`. Fixed by binding `const activeSignal = signal` once; `const` bindings preserve narrowing. Caught by `tsc --noEmit` (E2). Both failures are recorded verbatim in `output/m04-typescript-on-node/EVIDENCE.md`.

## Backlog

- **No graph backend coverage for the new build.** `graphify query` was run but the graph (`built_at_commit 68a6d69…`, 519 nodes) predates this M04 output; the new `output/m04-typescript-on-node/` nodes are not in it. Re-run `/graphify .` (or `graphify update .`) if graph evidence is wanted.
- **`fsevents@2.3.3` install script left unapproved.** npm 11 warned on fresh install in the build repo (optional macOS watch dep of `chokidar`; no watch script is used). Harmless, but noisy — approve explicitly if a watch workflow is added.
- **No ESLint/Prettier gate for `.ts` in this standalone build.** Consistent with the TS7 toolchain constraint (`typescript-eslint` peer range `<6.1`); `tsc --noEmit` is the only type gate. If a lint gate is desired later, keep it JS-only or revisit when typescript-eslint supports TS 7.
- **Teaching artifacts pending (stages 5–6).** `write-up.md`, `self-paced-learning.md`, `self-paced-work/`, `VALIDATION.md` are not yet produced; build the write-up/self-paced material from `EVIDENCE.md` only, then verify in a fresh `self-paced-work/` folder before declaring the module done.
- **Curriculum-repo commit pending.** `output/m04-typescript-on-node/` is uncommitted in the parent repo (and the pre-existing `.gitignore` hunk remains unrelated). Do not commit until explicitly requested.
