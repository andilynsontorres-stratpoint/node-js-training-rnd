# M01 Write-Up — Dev Environment, Git & GitHub

> Fill this in as you go, not after the fact. Write it so a trainee starting this stage next cohort
> could follow your path on their own.

## What I built

- **Repo:** [andilynsontorres-stratpoint/m01-hello-node](https://github.com/andilynsontorres-stratpoint/m01-hello-node)
  — created as a **public** repo, per program convention. Its module files are mirrored in
  `output/m01-dev-environment-git-github/build/` inside the main training repo; the GitHub repo remains
  the source of the PR and merge history.
- **Script:** `hello-node.mjs`, a dependency-free ESM script. Running `node hello-node.mjs` prints
  `Hello from Node.js, trainee!` (verified on `main` after the merge).
- **Toolchain files:** `.nvmrc` pinning `24` (Node 24 LTS, despite this machine running Node 26.13.0),
  `.gitignore`, `.env.example` and a README with setup, run and workflow instructions.
- **Merged PR with the conflict in its history:**
  [PR #1 — feat: add hello-node script](https://github.com/andilynsontorres-stratpoint/m01-hello-node/pull/1),
  merged 2026-11-30 as merge commit `6aafebcd7fda0c6a1f9e857df0d43183caaa7f41`.
- Supporting PRs: [PR #2](https://github.com/andilynsontorres-stratpoint/m01-hello-node/pull/2)
  planted the conflict (merged first, merge commit `5f7f907dcc00a8ca9105c018d48e94381ce36377`), and
  [PR #3](https://github.com/andilynsontorres-stratpoint/m01-hello-node/pull/3) corrected the README
  after the resolved greeting changed the script's output.

## Why it's built this way (key decisions)

- **Branches and commits.** `main` holds only the initial `chore: initialize public training repo`
  commit, so it stays releasable. All lab work went onto `feat/hello-node` in four small Conventional
  Commits: `fa1b1d2 chore: add node toolchain conventions`, `ff21f53 feat: add hello-node script`,
  `92ef7d5 docs: document setup and usage`, and `f714a7c chore: resolve greeting merge conflict`.
  Small commits are reviewable and make `git log` read like a story.
- **Public repo.** The brief resolves this stage to a public repo because branch protection on
  private repos depends on the GitHub plan. If it had been private with a no-direct-push rule, I
  would have had to configure branch protection and required checks so PRs were mandatory; the
  branch → PR → merge flow itself would be unchanged.
- **The conflict.** I created `feat/greeting-variant` from `main`, added `hello-node.mjs` with a
  different greeting, opened PR #2 and merged it first. PR #1 then conflicted on the same file
  (an add/add conflict in `hello-node.mjs`). I fetched, merged `origin/main` into `feat/hello-node`,
  opened the conflicted file, combined both greetings into `Hello from Node.js, trainee!`, staged the
  resolved file with `git add`, and committed the resolution before pushing. With `merge`, the
  resolution and the merge are visible in history; with `rebase` I would replay the commits onto the
  new `main` and could have had to resolve the same conflict more than once, ending with a linear
  history and no merge commit.
- **`.mjs`, `.gitignore`, `.env.example`.** `.mjs` gives native ESM on Node 24+ without adding a
  `package.json` in Week 1. The ignore file covers `node_modules/`, `.env`, `.env.test`, `*.db`, the
  generated Prisma client, `dist/` and `coverage/`; `.env.example` is committed even though nothing
  needs configuring yet, because the habit matters in later modules.

## How to build it (teach it to the next trainee)

1. **Set up the toolchain.** Install VS Code, Git 2.x, a Node version manager and Bruno, plus native
   build tools (Module 7's `better-sqlite3` needs them). Create the public repo with
   `gh repo create <owner>/<repo> --public` or on github.com, then clone it. Create `.nvmrc` with
   `24` and run `nvm install && nvm use`; check `node -v` matches the pin.
2. **Check your identity before committing.** If `git config user.name` is empty, set it locally so
   commits have a real author: a GitHub no-reply address such as
   `<id>+<login>@users.noreply.github.com` works.
3. **Start on a clean `main`.** Make one small initial commit (here, a README stub) and push it.
   `git status` should be clean before you branch.
4. **Branch before you edit.** `git switch -c feat/hello-node`. Add `.nvmrc`, `.gitignore` and
   `.env.example`, then `git add` those exact files and commit with `chore:`. Add `hello-node.mjs`
   and commit with `feat:`. Expand the README and commit with `docs:`. Each commit answers one
   question; never commit a real `.env`.
5. **Open the PR early.** `git push -u origin feat/hello-node`, then
   `gh pr create --base main --head feat/hello-node`. The PR now carries three Conventional Commits,
   satisfying the checkpoint; review the diff (`git diff`) before asking for review.
6. **Plant a real conflict.** Branch from `main` again (`git switch -c feat/greeting-variant
   origin/main`), add the *same* file with a different greeting, commit, push and open a second PR.
   Merge that second PR first. The first PR now shows a conflict.
7. **Resolve it on purpose.** `git switch feat/hello-node`, `git fetch origin`,
   `git merge origin/main`. Git stops with conflict markers in `hello-node.mjs`; choose or combine
   the intended lines, `git add hello-node.mjs`, then
   `git commit -m "chore: resolve greeting merge conflict"` and push. Do not resolve by blindly
   deleting the other side's change. Wait for GitHub to report `MERGEABLE`/`CLEAN`, then
   `gh pr merge 1 --merge` so the resolution stays in history.
8. **Close the loop.** If the resolution changed behaviour, fix the docs in another small PR (that
   is why PR #3 exists). Finally, re-check every checkbox in the Definition of done against the
   merged repo, not against memory.

## Concepts worth explaining

### Working tree → staging → commit

The working tree is what you are editing right now; the staging area is the snapshot you *choose*
to include; a commit is an immutable snapshot with a parent pointer. `git status` tells you which
files sit where, `git add` moves a change into staging, `git commit` records it, `git diff` shows
unstaged changes, and `git restore` discards them. In this lab I used `git stash push` to park a
scratch README edit, `git stash pop` to bring it back and `git restore README.md` to drop it — the
working tree was clean afterwards. Because each commit points to its parent, a branch is just a
name for a chain of snapshots, so branching is cheap and merging is an actual event.

### `git revert` vs `git reset`

`git revert <commit>` creates a **new** commit that applies the inverse of an existing one. History
moves forward, so it is safe on `main` or any branch someone else may have pulled. `git reset` moves
the current branch pointer instead: `--soft` keeps changes staged, `--mixed` keeps them unstaged,
and `--hard` discards them. It can erase commits from the branch, which is useful for reworking
local commits but dangerous once they are pushed. Rule of thumb: revert on shared history, reset on
work only you own.

## What tripped me up

- The add/add conflict looked different from a normal edit/edit conflict: both branches had *created*
  `hello-node.mjs`, so there was no common version of the file to compare against. The fix was the
  same — read the markers, combine the lines, stage the resolved file.
- Right after merging PR #2, `gh pr view 1` reported `mergeable: UNKNOWN` while GitHub recomputed
  mergeability. It changed to `MERGEABLE`/`CLEAN` shortly afterwards; no Git command was wrong.
- `git config user.name` and `user.email` were empty, so the first commits would have had an
  unusable author. I set a GitHub no-reply identity locally in the repo.
- This machine runs Node 26.13.0 while `.nvmrc` pins 24. The script still ran, but the version check
  is a real checkpoint in a cohort machine.
- After combining the two greetings, the README still promised the old output. I caught it in the
  final self-review and fixed it in PR #3 — a good reminder to re-read docs after a resolution.
- I had only one GitHub account, so PR #1 carries a self-review comment rather than a true peer
  review. The program's pair-review step needs a second trainee.

## Checkpoint evidence

- **Merged PR with 3+ Conventional Commits:**
  [PR #1](https://github.com/andilynsontorres-stratpoint/m01-hello-node/pull/1) — MERGED, four
  Conventional Commits (`fa1b1d2`, `ff21f53`, `92ef7d5`, `f714a7c`), merge commit `6aafebc`.
- **Conflict resolved in the history:** `f714a7c chore: resolve greeting merge conflict`, with
  `origin/main`'s merge of PR #2 as its second parent.
- **`.gitignore` and `.env.example`:** both present on `main`; `.gitignore` covers
  `node_modules/`, `dist/`, `coverage/`, `*.db`, `.env`, `.env.test`, the generated Prisma client,
  with `!.env.example`. No real `.env` or `*.db` exists.
- **`revert` vs `reset`:** my own explanation is in "Concepts worth explaining" above.
- **Script works on merged `main`:** `node hello-node.mjs` → `Hello from Node.js, trainee!`.
- **Definition of done:** all four boxes satisfied — merged PR with 3+ Conventional Commits,
  `.gitignore` present, `.env.example` present, and `revert` vs `reset` narrated in my own words.

## What I'd do differently

- Set the Git author identity during toolchain setup, before the first commit, instead of noticing
  it at commit time.
- Update the README in the *same* PR as the conflict resolution so the expected output never drifts
  from the script; that would have avoided PR #3.
- Pair with another trainee for a real review comment rather than a self-review, and have them try
  the branch → PR → merge guide unaided.
- Run `nvm use` and `node -v` explicitly before the lab so the local Node 26 runtime cannot mask a
  mismatch with the pinned 24.
