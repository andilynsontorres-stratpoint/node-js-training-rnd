# M04 Self-Paced Learning — TypeScript Basics & TypeScript on Node.js

A self-paced lab for Module 4. The point is to make the compiler do the teaching: set up a strict
TypeScript project on Node 24, port the M02 async toolkit with generics, model the Task domain with
utility types, and find out what Node's native type stripping actually does on this runtime.

Everything marked **Reference** comes from the worked build's `EVIDENCE.md` (blocks E1–E6), so you
can compare your own output. Do the exercises yourself first — this material deliberately contains
no solutions file.

## How to use this

- **Time:** ~8 hours (Week 2, Days 1–2 per the brief).
- **Prereqs:** M02 complete — have `async-toolkit.mjs` and its write-up on hand; keep the M03
  write-up nearby for the Node/npm habits. Read `modules/m04-typescript-on-node/brief.md` and
  `tasks.md` first.
- **Rules:** TypeScript 7.0.2, `@types/node@24`, Node 24 LTS (`.nvmrc`), exact-pinned versions.
  ESM with real `.ts` import specifiers; strict config; no `any`; unions instead of `enum`; no
  Express, Prisma or Zod runtime imports.
- **Workflow:** your own folder/repo, `nvm use`, a feature branch, Conventional Commits, PR → merge.
  Prove behaviour with `node:assert/strict` self-checks, not visual inspection.
- **When stuck:** write the smallest failing self-check, read the compiler error all the way to the
  end, change one thing, re-run `npm run typecheck`. Hints are below; answers are not.

## Learning objectives

By the end you should be able to:

- Configure a strict TypeScript 7 project on Node 24 and use `tsc --noEmit` as the only type gate.
- Port async utilities with generics (`retry<T>`, `mapLimit<T, R>`) and type caught errors as
  `unknown`, narrowing before use.
- Derive input types from a domain type with `Omit`, `Pick` and `Partial`, and explain why the
  allow-list matters.
- Model an outcome as a discriminated union `Result<T, E>` and narrow it without casts.
- Explain what `tsx`, Node's native type stripping and `tsc` each do — and what each does not do.

---

## Exercise 1 — Set the strict project up before porting anything

**Maps to:** `Setup`; `Research — TypeScript on Node.js` (project setup, `tsconfig.json` essentials,
`tsc --noEmit` gate).

### Goal

Create a reproducible TypeScript 7 project with a strict config and four scripts, and show that the
empty project type-checks cleanly before any toolkit code exists.

### Concepts to review

- Exact pins vs ranges; dev dependencies; `@types/node` matching the Node major version.
- `"type": "module"`, real `.ts` import specifiers, `allowImportingTsExtensions`.
- `strict`, `module`/`moduleResolution: NodeNext`, `verbatimModuleSyntax`, `erasableSyntaxOnly`,
  `noUncheckedIndexedAccess`, `noEmit`, `skipLibCheck`.
- Why `tsc --noEmit` is a gate, not a build step.

### Steps

1. Create `.nvmrc` with `24`, a `.gitignore` for `node_modules/`, and `package.json` with
   `"type": "module"`, `engines.node: ">=24 <25"`, exact-pinned `typescript@7.0.2`,
   `tsx@4.23.15` and `@types/node@24.19.2`, and scripts `typecheck`, `verify`, `start`, `strip`.
   Add the exact `allowScripts` entry npm asks for if an install script is blocked.
2. Write `tsconfig.json` with the flags listed above and `include: ["src/**/*.ts"]`.
3. Run `npm install`, then `npm run typecheck`. Add a tiny `src/types.ts` and re-run until it is
   clean. Record the actual commands, exit codes and output.
4. In your own notes, answer: what does `erasableSyntaxOnly` forbid, and why would that matter at
   runtime? What does `noUncheckedIndexedAccess` change about `items[i]`?

**Reference (E1, E2):** Node `v24.22.3`, npm `11.19.1`; `npm install` added **7 packages** in
**29s**, reported **0 vulnerabilities**, and warned that `esbuild@0.28.2`'s postinstall was not
approved (approving the exact version fixed it). `tsc --noEmit` was run repeatedly; the first
code-bearing run exited **1**, the final one exited **0** with only the two script lines as output.

### Self-check

- [ ] `node -v` reports Node 24 after `nvm use`.
- [ ] `npm run typecheck` exits 0 with no diagnostics.
- [ ] Every version in `package.json` is exact — no `^`, `~`, or `latest`.
- [ ] You can explain `noEmit` and `erasableSyntaxOnly` without looking at the README.

**Done when:** a fresh install and `npm run typecheck` both succeed before a single toolkit function
exists.

### Stretch

Add a deliberate `enum` to a scratch file and run `npm run typecheck`; read the error, then delete
the scratch file. Write down why a union type is the course's replacement.

---

## Exercise 2 — Port `sleep` and `retry<T>` with generics and `unknown`

**Maps to:** `Build` — "set up the TypeScript project before porting", "port `retry` as `retry<T>`",
"port `sleep`"; `Research` — generics, narrowing, `unknown` vs `any` vs `never`.

### Goal

Port `sleep` and `retry` from your M02 toolkit so their behaviour is unchanged but their contracts
are explicit: `Promise<T>` results, typed options, and narrowed error handling.

### Concepts to review

- Function generics: `retry<T>(fn: (attempt: number) => T | Promise<T>, opts): Promise<T>`.
- `catch (error: unknown)`; `instanceof` narrowing; `readonly` literal `code` fields.
- `AbortSignal`, `Promise.reject`, and why a `?.` guard may not survive into a later closure.
- `node:assert/strict` predicates typed as `(error: unknown) => boolean`.

### Steps

1. Copy the M02 behaviour of `sleep` and `retry` into `src/toolkit.ts`. Keep the exponential
   equal-jitter backoff and the plain `for` loop — `forEach`/`map` cannot await.
2. Add generics and typed option objects; define `TimeoutError`/`RetryError` with stable string
   codes and `attempts`, and preserve the original error as `cause`.
3. Port the corresponding `sleep` and `retry` self-checks into `src/checks.ts`. Narrow every
   inspected error before reading a property; do not cast to a convenient shape.
4. Run `npm run typecheck` and `npm run verify`. Fix compiler errors by changing the types, not by
   adding `any` or `@ts-ignore`.

**Reference (E2, E3):** `tsc` reported `Argument of type 'AbortSignal | undefined' is not
assignable to parameter of type 'AbortSignal'` at the abort closure — binding the signal once to a
`const` fixed it. After that, `npm run verify` printed **12 ✓ lines** ending with
`All async toolkit self-checks passed.` (the count includes the other two utilities; that is the
expected final total).

### Self-check

- [ ] `npm run typecheck` exits 0 and `npm run verify` reports all checks passing.
- [ ] No `any`, `@ts-ignore` or non-null assertion appears in your error handling.
- [ ] A self-check proves `RetryError.cause` keeps the original error and `attempts` equals the
      attempt count.

**Done when:** an abort during backoff stops the loop promptly and the compiler knows the type of
every value in the retry path.

### Stretch

Write a check where the retried function throws `undefined`, and confirm your narrowing code still
reports a rejection rather than treating "undefined" as "no failure".

---

## Exercise 3 — Port `withTimeout<T>` and `mapLimit<T, R>`, keeping order and the failure flag

**Maps to:** `Build` — "port `withTimeout` and `mapLimit<T, R>`"; `Verify` — "toolkit runs
successfully via `tsx`".

### Goal

Finish the toolkit generics while preserving the two subtle behaviours: a timeout only stops
waiting, and a worker pool must reject even when the thrown value is `undefined`.

### Concepts to review

- `Promise.race` with a typed deadline (`Promise<never>`), clearing timers in `finally`.
- A boolean failure flag vs an `undefined` sentinel.
- `noUncheckedIndexedAccess` and local, justified assertions.
- Results in input order with a bounded number of workers.

### Steps

1. Port `withTimeout<T>`: a no-op catch on the pending promise, a `TimeoutError` after `ms`, and
   an optional abort race. Clean up the timer and listener in `finally`.
2. Port `mapLimit<T, R>` with `items: readonly T[]`, a worker function typed `Promise<void>`, and
   `results: R[]` filled by index. Track failure with a boolean and keep the thrown value as
   `unknown`.
3. Port the remaining self-checks: fast/slow/abort timeout paths, concurrency cap, input order,
   empty input, first failure stops scheduling, and `throw undefined`.
4. Run `npm run typecheck` then `npm run verify`.

**Reference (E3):** 12/12 checks passed. Specifically: `mapLimit caps concurrency at 3 and
preserves input order`, `mapLimit rethrows the first failure without running the whole list`, and
`mapLimit rejects even when the thrown value is undefined`. The last one is the M02 bug that a
sentinel-based failure check would silently reintroduce.

### Self-check

- [ ] `npm run verify` prints all 12 ✓ lines and no unhandled-rejection warning.
- [ ] `results` keeps input order even when delays finish out of order.
- [ ] A `throw undefined` from a worker still rejects.

**Done when:** every M02 behaviour is covered by an assertion and the strict config still reports
zero errors.

### Stretch

Change `limit` to 1 and assert that no two workers are active at once; then try an empty input and
explain why no worker starts.

---

## Exercise 4 — Derive the Task domain types and a `Result<T, E>` union

**Maps to:** `Build` — "model the Task domain with utility types", "model a discriminated-union
`Result<T, E>`"; `Research` — `type` vs `interface`, utility types, `unknown` vs `any` vs `never`.

### Goal

Describe the Task domain once and derive create/update contracts from it, then model success and
failure as two branches you can narrow without casts.

### Concepts to review

- `Omit`, `Pick`, `Partial`, `readonly`, optional properties; structural typing.
- Discriminated unions and exhaustiveness with `never`.
- Why `TaskStatus` is a union, not an `enum` (erasable syntax).

### Steps

1. Write `src/types.ts`: a `Task` type with `id`, `title`, `description?`, `status`, `dueDate?`,
   `priority?`, `userId`, `createdAt`, `updatedAt`; `TaskStatus` as
   `"todo" | "in_progress" | "done"`.
2. Derive `CreateTaskInput` by removing server-owned fields and making `status` optional (the
   server defaults it). Derive `UpdateTaskInput` from an explicit allow-list of patchable fields,
   so `id`, `userId` and timestamps cannot be updated.
3. Add `Result<T, E> = { ok: true; value: T } | { ok: false; error: E }` with `ok()`/`err()`
   helpers, plus a `describeTaskStatus` switch that ends in `assertNever`.
4. Write `src/main.ts`: a small `createTask(input): Result<Task, string>` that rejects a blank
   title, then narrows the result on `ok` and prints the outcome. Run `npm run typecheck` and
   `npm start`.

**Reference (E2, E4):** The worked build's first `CreateTaskInput` attempt failed to compile:
`Property 'status' is missing ... but required in type 'Omit<Task, "createdAt" | "id" | "updatedAt">'`.
Its final demo printed `created #1 "Port the M02 toolkit" — not started`,
`updated status: being worked on`, and `blank title -> title must not be empty`.

### Self-check

- [ ] `npm run typecheck` exits 0 and `npm start` prints your demo output.
- [ ] You cannot pass `id` or `userId` in an `UpdateTaskInput` value.
- [ ] Your `Result` narrowing reads `.value` only on `ok: true` and `.error` only on `ok: false`,
      with no cast.

**Done when:** changing `Task` forces you to revisit the derived types, and adding a new status
forces you to handle it in `describeTaskStatus`.

### Stretch

Add a fourth `TaskStatus` value without handling it in the switch and read the compiler error.
Then remove it and explain what `never` bought you.

---

## Exercise 5 — Run TypeScript three ways and explain the difference

**Maps to:** `Verify` — zero `tsc --noEmit` errors, toolkit via `tsx`, native stripping attempted on
Node 24; `Research` — three ways to run TypeScript, TypeScript 6 → 7, reading compiler errors.

### Goal

Prove the build with the three execution paths and write down exactly what each one did on your
runtime, including anything that surprised you.

### Concepts to review

- `tsx` (transpile + tsconfig-aware dev runner), Node native type stripping (erase + run), `tsc`
  (type check, no emit in this project).
- Erasable-only syntax and real `.ts` specifiers.
- Node 24 vs Node 26: on 24 this is awareness-level, not a hard pass/fail gate.

### Steps

1. Run `npm run typecheck`, `npm run verify`, `npm start` and `npm run strip` in that order. Copy
   each command, exit code and output into your evidence log — including failures.
2. Compare the `tsx` output with the `node` output byte for byte. Note any warning on stderr.
3. Answer in writing: which of the four commands is the type gate? Why does stripping work here?
   What would break if you used `enum` or extensionless imports?

**Reference (E2–E6):** On Node **v24.22.3**, `npm run typecheck` exited **0**, `npm run verify`
reported **12/12**, `npm start` ran the checks plus the demo, and `npm run strip` (`node src/main.ts`)
exited **0** with the **same output as `tsx` and no stderr warning** (E5). Node ignored
`tsconfig.json` entirely on that run; `tsc --noEmit` remained the only type check. The gates were
re-run on merged `main` with the same results (E6).

### Self-check

- [ ] All four commands ran, and their real output is recorded with exit codes.
- [ ] You can say which runner reads `tsconfig.json` and which does not.
- [ ] You can explain why "it ran under Node" is not proof that it type-checks.

**Done when:** your explanation of the three paths would help a trainee choose the right command.

### Stretch

On a scratch copy, change one type annotation to a value error that `tsc` catches but stripping
ignores; observe that `node` still runs while `npm run typecheck` fails. Restore the file.

---

## Final self-review

- [ ] Every Definition-of-done checkbox in `modules/m04-typescript-on-node/brief.md` is satisfied.
- [ ] Your evidence log contains real output, not retyped or rounded numbers.
- [ ] Your branch → PR → merge history is recorded.
- [ ] You can explain `unknown` vs `any`, and `type` vs `interface`, unaided.
