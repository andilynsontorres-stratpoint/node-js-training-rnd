# output/ — completed module builds

One folder per training module. Every folder has the same shape, so you can tell at a glance what
runs, what documents it, and what proves the material works.

```
output/Mxx-<slug>/
├── build/                  # the build — every runnable file lives here
├── EVIDENCE.md             # captured commands + real output, appended per task during Apply
├── write-up.md             # trainee deliverable (module template headings)
├── self-paced-learning.md  # lab exercises derived from EVIDENCE.md
├── VALIDATION.md           # proof that the material's own commands run
└── self-paced-work/        # independent learner solution used to verify the material
```

## Rules

- **`build/` is the only runnable code.** It mirrors the module's public repo (own history and PRs
  on GitHub). Nothing loose at the module root is an entrypoint; docs sit next to `build/`, not in it.
- **`self-paced-work/` is not a copy of `build/`.** It is a second solution written from the material
  alone and must not import from `build/`. It exists to prove the material is complete.
- **`EVIDENCE.md` is written during the build, never after.** Numbers in `write-up.md` and
  `self-paced-learning.md` trace back to it.
- **Generated files stay out of git.** `node_modules/` and lab output (`data/`, reports, logs) are
  git-ignored and safe to delete; the module's own README or VALIDATION.md says how to regenerate them.
- **Validation filenames are uniform.** `VALIDATION.md` is the stage-6 report in every module.

## Modules

| Module                              | `build/` contains                                                                                   | Teaching artifacts                                  | Notes                                                                                                                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `m01-dev-environment-git-github`    | `hello-node.mjs` + toolchain files                                                                  | write-up, self-paced-learning, VALIDATION           | Written before the `EVIDENCE.md` / `self-paced-work/` rules; exercises were validated against the public repo and the evidence is cited inline in `VALIDATION.md` (PRs, commits, commands). |
| `m02-modern-javascript-async-await` | async toolkit, `node:fs` refactor, event-loop demo, fixtures                                        | write-up, self-paced-learning, VALIDATION           | `EVIDENCE.md` is not present; captured output is quoted in `write-up.md` and `VALIDATION.md`.                                                                                               |
| `m03-nodejs-runtime-npm`            | `log-report` CLI + bare `node:http` server, scripts, fixture                                        | EVIDENCE, write-up, self-paced-learning, VALIDATION | Full pipeline. Regenerate lab data with `node scripts/generate-log.mjs`.                                                                                                                    |
| `m04-typescript-on-node`            | strict TypeScript port of the toolkit + Task domain types                                           | EVIDENCE, write-up, self-paced-learning, VALIDATION | Full pipeline. Run `npm install` in `build/` (and in `self-paced-work/`).                                                                                                                   |
| `m05-express-task-api-v1`           | — (build lives at `task-api/` in the repo root)                                                     | EVIDENCE, write-up, self-paced-learning, VALIDATION | Module folder holds teaching artifacts only.                                                                                                                                                |
| `m06-sql-fundamentals-sqlite`       | hand-written SQL: schema, seed, 22 graded exercises, transaction, injection demo + fix, Mermaid ERD | EVIDENCE, write-up, self-paced-learning, VALIDATION | SQL only — no Node build, no `npm install`. Rebuild the database with `./db/00-rebuild.sh`; the `data/` file is generated and git-ignored. The second solution lives in `self-paced-work/`. |
| `m07-prisma-orm-migrations`         | — (build lives at `task-api/` in the repo root)                                                     | EVIDENCE, write-up, self-paced-learning, VALIDATION | Module folder holds teaching artifacts plus the verified learner solution in `self-paced-work/`. |
| `m08-zod-validation`                | — (build lives at `task-api/` in the repo root)                                                     | EVIDENCE, write-up, self-paced-learning, VALIDATION | Module folder holds artifacts plus a git-ignored `self-paced-work/` verification copy. Build changes: strict Zod request contracts, typed `validate({ body, params, query })`, ZodError → envelope details, fail-fast env validation. |

## Verify a module still runs

```sh
# m01
cd output/m01-dev-environment-git-github/build && node hello-node.mjs

# m02
cd output/m02-modern-javascript-async-await/build && node async-toolkit.mjs

# m03
cd output/m03-nodejs-runtime-npm/build && node scripts/verify.mjs

# m04
cd output/m04-typescript-on-node/build && npm install && npm run typecheck && npm run verify

# m06
cd output/m06-sql-fundamentals-sqlite/build && ./db/00-rebuild.sh && ./scripts/run-all.sh

# m06 self-paced work (the second, independent solution)
cd output/m06-sql-fundamentals-sqlite/self-paced-work && ./rebuild.sh && ./run-all.sh
```

Each command runs inside `build/`, so relative imports and fixtures resolve exactly as they did when
the evidence was captured.
