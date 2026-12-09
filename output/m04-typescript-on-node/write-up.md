# M04 Write-Up — TypeScript Basics & TypeScript on Node.js

Commands, exit codes and outputs below come from `EVIDENCE.md` (blocks E1–E6); the block reference is
shown so each claim can be re-run. Explanations are my own.

## What I built

The M02 async toolkit ported to strict TypeScript, plus the Task domain types the rest of the
program will use. The build lives in the public repo
[andilynsontorres-stratpoint/m04-typescript-toolkit](https://github.com/andilynsontorres-stratpoint/m04-typescript-toolkit):

- **PR #1** — "Port the M02 async toolkit to strict TypeScript" — merged as `244c703`, built from
  `e7d522e` (`feat: set up strict TypeScript project and port the async toolkit`) and `5051303`
  (`test/docs: assert the ported toolkit and document the run modes`) (E6).

The runtime is Node **v24.22.3** with npm 11.19.1; `npm install` added **7 packages** in **29s**
and reported **0 vulnerabilities** (E1). TypeScript is pinned to **7.0.2**, tsx to **4.23.15** and
`@types/node` to **24.19.2**.

- `src/toolkit.ts` — `sleep`, `retry<T>`, `withTimeout<T>`, `mapLimit<T, R>` with typed
  `TimeoutError` (`code: "ETIMEDOUT"`) and `RetryError` (`code: "ERETRY"`, `attempts`).
- `src/types.ts` — `Task`, derived `CreateTaskInput` / `UpdateTaskInput`, and the discriminated
  union `Result<T, E>` with `ok()` / `err()` constructors and an `assertNever` exhaustiveness
  guard.
- `src/checks.ts` — the 12 M02 self-checks, ported with type-checked failure predicates.
- `src/main.ts` — runs the checks, then a deterministic Task-domain demo that narrows a
  `Result<Task, string>`.
- `tsconfig.json` — strict, `noEmit`, `module`/`moduleResolution: NodeNext`, real `.ts` specifiers,
  `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, `verbatimModuleSyntax`.

`npm run typecheck` (`tsc --noEmit`) exited **0** (E2), `npm run verify` passed **12/12** checks
(E3), and `node src/main.ts` under native type stripping exited **0** with the same demo output
(E5). The gates were re-run from merged `main` on a fresh install with the same results (E6).

## Why it's built this way (key decisions)

- **Derive the input types, don't retype them.** `CreateTaskInput` is
  `Omit<Task, "id" | "status" | "createdAt" | "updatedAt"> & { status?: TaskStatus }`: the server
  owns `id` and the timestamps, and `status` has a server default. My first attempt omitted only
  `id`/timestamps and re-declared `status?: TaskStatus` — `tsc` rejected it because `Omit` still
  carried the required `status` (E2). The fix is to omit a field *before* relaxing it.
- **Make the update allow-list explicit.** `UpdateTaskInput` is
  `Partial<Pick<Task, "title" | "description" | "status" | "dueDate" | "priority">>`, not
  `Partial<Omit<Task, "id" | ...>>`. `Pick` states exactly what a client may patch, so adding a new
  field to `Task` later cannot silently make it updatable.
- **`Result<T, E>` is a discriminated union, not `{ value?: T; error?: E }`.** Both branches carry
  a literal `ok` tag, so the impossible "both set / neither set" states cannot be constructed, and
  checking `ok` narrows the other property without a cast. The demo in `main.ts` reads `.value` only
  on `ok: true` and `.error` only on `ok: false` (E4).
- **`unknown` at every error boundary.** `catch` gives `unknown` under `strict`; the checks narrow
  with `instanceof` (`RetryError`, `TimeoutError`, `Error`) before reading `.code`, `.attempts` or
  `.cause` (E3). `any` would have made those assertions meaningless. `never` appears in
  `assertNever`: it turns "did we handle every `TaskStatus`?" into a compiler question.
- **One local assertion, not a weaker config.** `noUncheckedIndexedAccess` makes `source[index]`
  `T | undefined` even when a loop guard proves `index < source.length`. Rather than switching the
  flag off, the port asserts at that single, commented read site (E2, E3).
- **Erasable syntax is a runtime requirement, not a style preference.** `TaskStatus` is a union
  instead of `enum`, there are no parameter properties, and every relative specifier is `.ts`.
  That is exactly what let `node src/main.ts` execute the same source as `tsx` on Node 24 (E5).
- **The `mapLimit` failure flag stays a boolean.** `throw undefined` is legal JavaScript; a
  `failure === undefined` sentinel would resolve with holes in the results array. The M02 bug is
  pinned by a check that throws `undefined` and asserts rejection (E3).

## How to build it (teach it to the next trainee)

The utility-types guide I would give the next trainee — reasoning first, syntax second:

1. **Set the project up before writing code.** Pin Node 24 (`.nvmrc`), install TypeScript 7, tsx
   and `@types/node@24` at exact versions, and write `tsconfig.json` with `strict`,
   `moduleResolution: NodeNext`, `allowImportingTsExtensions`, `verbatimModuleSyntax`,
   `erasableSyntaxOnly`, `noUncheckedIndexedAccess` and `noEmit`. Add `typecheck`, `verify`,
   `start` and `strip` scripts, run `npm run typecheck` on an empty `src/` folder, and check any
   install-script warning before going further (E1, E2).
2. **Start from the domain type as the single source of truth.** Write `Task` once, with only the
   fields that really exist. Ask two questions for every other type you need: *who owns this
   field?* and *may a caller change it?*
3. **Remove server-owned fields with `Omit`.** For creation, the server owns `id`, `createdAt` and
   `updatedAt`; `status` is owned by the caller but has a default. Omit all four, then add back
   `status?: TaskStatus`. If you omit only three, the original required `status` survives the
   intersection and your demo fails to compile — that is the exact error in E2.
4. **Build update payloads with `Pick` then `Partial`, not with `Partial<Omit<...>>`.** The
   remaining fields are an allow-list: `title`, `description`, `status`, `dueDate`, `priority`.
   `Partial` then makes every allowed field optional. With `Pick`, a newly added `Task` field is
   *not* updatable until you deliberately add it.
5. **Model outcomes with a tag you can switch on.** `Result<T, E>` is
   `{ ok: true; value: T } | { ok: false; error: E }`; `ok(T)` and `err(E)` are tiny constructors
   so call sites never build a half-valid object. When you handle one, handle both — the second
   branch is where error information lives (E4).
6. **Port the toolkit in dependency order.** `sleep` first (it is `retry`'s backoff), then
   `retry<T>`, `withTimeout<T>` and `mapLimit<T, R>`. Add generics to the value-producing
   functions, keep `catch (error: unknown)`, and write the assert checks beside each utility so
   the type annotations have runtime proof (E3).
7. **Run it three ways and know what each proves.** `npm run verify` / `npm start` (tsx),
   `npm run strip` (Node), and `npm run typecheck` (`tsc`). Record what actually happened rather
   than assuming the runners are equivalent (E3, E5).
8. **Keep the branch → PR → merge habit.** Two Conventional Commits were enough for this build —
   one `feat:` for the project + port, one `test/docs:` for the checks and README — because the
   toolkit was developed file by file instead of being reconstructed after the fact (E6).

## Concepts worth explaining

**`unknown` vs `any` vs `never`.** `any` tells the compiler "stop checking this value", which
silently propagates a guess through every function that touches it. `unknown` is the honest top
type: you may receive it, but you must narrow it (`typeof`, `instanceof`, a type guard, a check)
before using any property — exactly what the failure predicates in `checks.ts` do (E3). `never` is
the opposite: a value that cannot exist. `assertNever(status)` accepts `never`, so if a new
`TaskStatus` appears and the switch does not handle it, `status` is no longer `never` and the build
fails (E4). Together they replace "I hope this is a string" with compiler-enforced steps.

**`type` vs `interface`.** Both describe shapes structurally: a value fits if it has the required
properties, regardless of how the shape was named. I used `type` throughout because it composes:
`Result<T, E>` is a union of two object shapes, `CreateTaskInput` is an `Omit` intersection with an
override, and `UpdateTaskInput` is `Partial<Pick<...>>` — all operations that `interface` cannot
express on its own. An `interface` would be the better fit for a public object contract that you
expect others to augment via declaration merging; that is not what these types are doing. The
practical test for this module: if you need a union, an intersection or a mapped type, reach for
`type`.

## What tripped me up

Two real compiler errors from the first `npm run typecheck`, kept verbatim in E2:

```
src/main.ts(35,28): error TS2345: Argument of type '{ title: string; userId: number; priority: number; }' is not assignable to parameter of type 'CreateTaskInput'.
  Property 'status' is missing in type '{ title: string; userId: number; priority: number; }' but required in type 'Omit<Task, "createdAt" | "id" | "updatedAt">'.
src/toolkit.ts(62,26): error TS2345: Argument of type 'AbortSignal | undefined' is not assignable to parameter of type 'AbortSignal'.
  Type 'undefined' is not assignable to type 'AbortSignal'.
```

The first looked like a contradiction: I had written `status?: TaskStatus`, so why was it
required? Because the intersection with `Omit<...>` still contained the original required
`status`. Omitting `status` before re-declaring it fixed it.

The second was about timing, not types: `signal?.aborted` narrowed the parameter at the call site,
but `signal` is a destructured (and therefore reassignable) parameter, so TypeScript would not
trust that narrowing inside the later `setTimeout`/`onAbort` closures. Binding it once to
`const activeSignal = signal` gives the closures a binding whose type cannot change. Both errors
would have been easy to silence with a cast; fixing the types taught the actual rule.

**`tsx` vs native type stripping.** Both produced the same 12 ✓ lines and the same demo output on
Node 24.22.3 (E3, E5), but they are not equivalent. `tsx` transpiles with esbuild and reads
`tsconfig.json`; Node's stripper erases annotations and ignores `tsconfig.json` entirely —
`strict`, `noUncheckedIndexedAccess` and `noEmit` had no effect on that run. A green strip run
proves the file is erasable and runnable; only `tsc --noEmit` proves it is type-correct.

The install also warned that `esbuild@0.28.2`'s postinstall script was not approved by npm 11;
approving the exact version made the runner work (E1).

## Checkpoint evidence

- **Type gate:** `npm run typecheck` → exit 0 after the two fixes (first run exit 1, kept in E2):

  ```
  > m04-typescript-toolkit@1.0.0 typecheck
  > tsc --noEmit
  ```

- **Toolkit via tsx:** `npm run verify` → exit 0, 12 ✓ lines, ending with
  `All async toolkit self-checks passed.` (E3).
- **Task domain:** `npm start` → exit 0 and

  ```
  Task domain demo
  created #1 "Port the M02 toolkit" — not started
  updated status: being worked on
  blank title -> title must not be empty
  ```

  (E4).

- **Native stripping:** `npm run strip` (`node src/main.ts`) → exit 0 on Node v24.22.3, same
  output as `tsx`, no stderr warning (E5).
- **Merged main:** re-ran all three gates on a fresh install of `244c703` — typecheck 0, verify
  12/12, strip 0 (E6).

## What I'd do differently

- Write `types.ts` and run `npm run typecheck` *before* `main.ts`; the `CreateTaskInput` error
  would have surfaced in isolation, with less code to re-read.
- Bind the abort signal to a `const` from the first draft of `sleep`. "It worked in JavaScript"
  is not evidence that the narrowing survives a closure in TypeScript.
- Put the `esbuild@0.28.2` approval in `package.json` in the first commit, so a fresh clone does
  not need an extra approve-and-rebuild step (E1).
- Keep a tiny `Result` narrowing demo in the checks from the start, rather than adding it only in
  `main.ts`; it is the kind of code that benefits most from being compiled on every edit.
