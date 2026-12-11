# M04 — Validation of the self-paced material

Verifies `self-paced-learning.md` by running its commands in `self-paced-work/`, an independent
learner solution that imports nothing from the reference build at `output/m04-typescript-on-node/build/`
(`grep -r "../" src package.json tsconfig.json` → no matches).

Runtime: pinned Node **v24.22.3**, npm **11.19.1**, TypeScript **7.0.2**. The machine default shell
reports Node v26.13.0 / npm 11.20.0, so every command below was run after `nvm use 24`. Where that
matters it is noted in the findings.

## Command matrix

| # | Material command | Exit | Result |
| --- | --- | --- | --- |
| 1 | `nvm use` / `node -v` | 0 | `v24.22.3` (`.nvmrc` = `24`) |
| 2 | `npm install --no-fund` | 0 | `added 7 packages, and audited 8 packages in 8s`; `found 0 vulnerabilities` |
| 3 | `npm run typecheck` | 0 | `tsc --noEmit`, no diagnostics |
| 4 | `npm run verify` | 0 | **12/12** ✓ lines; `All async toolkit self-checks passed.` |
| 5 | `npm start` | 0 | 12/12 checks + `Task domain demo` output |
| 6 | `npm run strip` | 0 | `node src/main.ts`; output identical to `npm start` apart from the npm banner |

`tsx` and native stripping produced the same program output; the only lines that differ are npm's own
`> name@version script` banner. That is the material's central claim, observed directly:

```
$ diff <(npm start output) <(npm run strip output)
2,3c2,3
< > m04-typescript-toolkit-self-paced@1.0.0 start
< > tsx src/main.ts
---
> > m04-typescript-toolkit-self-paced@1.0.0 strip
> > node src/main.ts
```

## Exercise-by-exercise verification

### Exercise 1 — Strict project setup

- [x] `.nvmrc` = `24`; `node -v` under `nvm use` = `v24.22.3`.
- [x] `package.json` pins `typescript@7.0.2`, `tsx@4.23.15`, `@types/node@24.19.2` exactly, and
      carries `allowScripts: { "esbuild@0.28.2": true }` so a fresh install is not blocked.
- [x] `npm install` succeeded and reported 0 vulnerabilities.
- [x] `npm run typecheck` exits 0 on the finished project (the exercise asks for it before toolkit
      code; the same config was validated with `src/types.ts` in place).
- [x] `tsconfig.json` contains `strict`, `module`/`moduleResolution: NodeNext`,
      `allowImportingTsExtensions`, `verbatimModuleSyntax`, `erasableSyntaxOnly`,
      `noUncheckedIndexedAccess`, `noEmit`, `skipLibCheck`, `types: ["node"]`.

Finding: this install took **8s** where the reference build recorded **29s** (E1). Both are the
same command on the same runtime; the difference is network/cache variance, and the material only
cites the reference number as a comparison, not a requirement.

### Exercise 2 — `sleep` and `retry<T>`

- [x] `npm run typecheck` exits 0; `npm run verify` passes the sleep/retry checks.
- [x] No `any`, `@ts-ignore` or non-null assertion in error handling (`grep` over `src/`).
- [x] `retry` check asserts `RetryError.code === "ERETRY"`, `.attempts === 3`, and
      `.cause.message === "still broken"`.
- [x] Abort-during-backoff check stops in under 1 s with `delayMs: 1000` and `retries: 5`.

### Exercise 3 — `withTimeout<T>` and `mapLimit<T, R>`

- [x] `npm run verify` prints all 12 ✓ lines with no unhandled-rejection warning.
- [x] `mapLimit caps concurrency at 3 and preserves input order` passes.
- [x] `mapLimit rejects even when the thrown value is undefined` passes — the `throw undefined`
      check the exercise calls out.
- [x] Empty input is a no-op and `limit: 0` rejects with `RangeError`.

### Exercise 4 — Task domain and `Result<T, E>`

- [x] `npm run typecheck` exits 0; `npm start` prints:

  ```
  Task domain demo
  created #1 "Port the M02 toolkit" — not started
  updated status: being worked on
  blank title -> title must not be empty
  ```

- [x] `UpdateTaskInput` is `Partial<Pick<...>>` over `title`/`description`/`status`/`dueDate`/
      `priority`, so `id`, `userId` and timestamps are not assignable.
- [x] `Result` narrowing reads `.value` only on `ok: true` and `.error` only on `ok: false`; no
      casts. `describeTaskStatus` ends in `assertNever`.
- [x] Adding an unhandled `TaskStatus` is a compile error. Verified on a scratch copy of
      `types.ts` with a fourth `"archived"` member added to the union (then deleted):

  ```
  $ npx tsc --ignoreConfig --noEmit --strict --noUncheckedIndexedAccess --erasableSyntaxOnly \
      --module nodenext --moduleResolution nodenext --allowImportingTsExtensions \
      --verbatimModuleSyntax --target ES2025 --lib ES2025 --types node .scratch/types.ts
  .scratch/types.ts(46,26): error TS2345: Argument of type '"archived"' is not assignable to parameter of type 'never'.
  EXIT:1
  ```

  `--ignoreConfig` is needed because TypeScript 7 refuses to combine a positional file list with a
  nearby `tsconfig.json` (error TS5112); the flags mirror the project config.

### Exercise 5 — Three run modes

- [x] `npm run typecheck` → exit 0 (`tsc` only; `noEmit`).
- [x] `npm run verify` / `npm start` → `tsx`, 12/12 and demo.
- [x] `npm run strip` (`node src/main.ts`) → exit 0 with the same output and no stderr warning.
- [x] The explanation matches observation: `tsx` reads `tsconfig.json`; Node's stripper ignores it,
      so `tsc --noEmit` remains the only type gate.

The stretch check (a type error that `tsc` catches but stripping ignores) was run on a scratch file
`.scratch/bad.ts` containing `const value: number = "not a number"; console.log(...)`, then deleted:

```
$ npx tsc --ignoreConfig --noEmit --strict --target ES2025 --lib ES2025 --types node .scratch/bad.ts
.scratch/bad.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.
TSC_EXIT:1

$ node .scratch/bad.ts
ran with value: not a number
NODE_EXIT:0
```

The checked-in solution is the one validated above; both scratch copies were removed afterwards.

## Findings

1. **No material defects found.** All commands in `self-paced-learning.md` ran as written on the
   pinned runtime, and the outputs support every Reference claim in the exercises.
2. **Runtime discipline is load-bearing.** A shell without `nvm use` reports Node v26.13.0; the
   material and evidence are pinned to v24.22.3. The `nvm use` step is therefore part of the
   material, not a formality — recorded here so a future verifier does not compare across runtimes.
3. **Install duration is environment-dependent** (8s here vs 29s in E1). The material does not
   assert a duration; only package count and vulnerability count are compared, and both match.
4. **`self-paced-work/` is a learner solution, not a shipped reference.** It exists to verify the
   material; `self-paced-learning.md` deliberately contains no solution text.

## Verdict

Stage 6 passes: every exercise command was executed in a folder with no dependency on the reference
build, and all six commands exited 0 with the expected output. Material is runnable as written.
