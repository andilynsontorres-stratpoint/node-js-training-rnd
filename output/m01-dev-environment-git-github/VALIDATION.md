# M01 Self-Paced Learning — Validation Report

**Date:** 2026-12-01  
**Scope:** Validate `self-paced-learning.md` against the actual M01 deliverables in this output folder and the public repo `andilynsontorres-stratpoint/m01-hello-node`.

## Evidence checked

- Module files: `output/m01-dev-environment-git-github/build/` (mirrored from the public repo; that working copy was clean before the move)
- Remote: `origin` = `https://github.com/andilynsontorres-stratpoint/m01-hello-node.git`
- Runtime/tools observed: Node `v26.13.0` (local), Git `2.56.0`, `gh` authenticated earlier in session
- Script run: `node hello-node.mjs` → `Hello from Node.js, trainee!`
- Merged PRs: #1 `6aafebc` (4 commits), #2 `5f7f907`, #3 `3836366`
- Conflict evidence: `f714a7c chore: resolve greeting merge conflict` has merge parents including PR #2 merge on `origin/main`
- `.gitignore` covers required patterns and `git check-ignore -v` confirms `.env`, `.env.test`, `*.db`, generated Prisma client, `node_modules/`, `dist/`, `coverage/` are ignored; `.env.example` is not ignored.
- Git mental-model commands exercised on a throwaway branch: `status`, `stash`/`pop`, `restore`, `revert`, `reset --soft/--hard`; branch deleted and `main` left clean.
- Write-up present: `output/m01-dev-environment-git-github/write-up.md`, filled from template with evidence and `revert` vs `reset` explanation.

## Exercise validation

| Exercise | Result | Notes |
| --- | --- | --- |
| 1 — Toolchain and repo | **PASS with caveat** | Git/Node work; `.nvmrc` pins `24`; public GitHub repo exists and `origin` is configured; local Git identity configured. Caveat: this machine runs Node 26.13.0, so `node -v` does not match `.nvmrc` unless a version manager switches to 24. VS Code/Bruno/native build tools are not verifiable from CLI here. |
| 2 — Git mental model and hygiene | **PASS** | `.gitignore` includes all required Node patterns plus `!.env.example`; `.env.example` committed/comment-only; ignore behaviour verified with `git check-ignore -v`. Stash/restore/revert/reset practiced on throwaway branch. |
| 3 — `hello-node` on feature branch | **PASS** | `hello-node.mjs` exists, dependency-free ESM, runs successfully. PR #1 contains 3+ Conventional Commits (`chore:`, `feat:`, `docs:` plus resolution commit). Work was done on feature branches, not directly on `main`. |
| 4 — PR, conflict, resolve, merge | **PASS** | PR #2 planted same-file/add-add conflict and was merged first; PR #1 shows conflict resolution commit `f714a7c`; PR #1 merged (`6aafebc`). Final script runs on `main`. Self-review comment exists but no second trainee peer review — acceptable caveat per material. |
| 5 — Verify, revert vs reset, write-up | **PASS** | Brief Definition of done satisfied: merged PR with 3+ Conventional Commits, `.gitignore` covers Node list, `.env.example` present, `revert` vs `reset` narrated in write-up. Write-up is present in output folder and includes concrete evidence links/hashes. |

## Definition of done (brief)

- [x] A merged pull request with 3 or more Conventional Commits — PR #1, 4 commits.
- [x] `.gitignore` present and covering the Node-project list — verified by content and `git check-ignore`.
- [x] `.env.example` present — committed, no secrets.
- [x] Can narrate `git revert` vs `git reset` — explained in write-up Concepts section; revert/reset commands exercised on throwaway branch during validation.

## Material quality check

The self-paced material is **accurate and usable** for M01. It aligns with `brief.md` and `tasks.md`: correct toolchain, `.nvmrc` pin, public-repo convention, Conventional Commits, 3+ commits, deliberate conflict, and revert/reset explanation.

Minor improvement opportunities (not blockers):
- Add an explicit note in Exercise 1: "If your shell reports Node 26 but `.nvmrc` pins 24, run `nvm use`/`fnm use` and record both values; the pin is the source of truth."
- Add an explicit "do not fabricate PR links or hashes" note in Exercise 5 for agent-assisted runs.
- In Exercise 4, mention that GitHub mergeability may briefly report `UNKNOWN` after a base PR merges.

## Verdict

**VALIDATED — PASS (with documented environment caveats).** The M01 output satisfies the self-paced learning exercises and the module Definition of done. Caveats: local Node runtime is 26 vs `.nvmrc` 24; VS Code/Bruno/native build tools and a true second-peer review were not CLI-verifiable in this environment.