# M01 Self-Paced Learning Material — Dev Environment, Git & GitHub

**Module:** M01 — Dev Environment, Git & GitHub (Week 1, Day 1, ~4 hours)  
**Goal:** Set up your toolchain, practice the everyday Git workflow, and take a real change through branch → PR → merge on a public repo, including a deliberately resolved merge conflict.

## How to use this guide

- Work through the exercises in order. Each builds on the previous one.
- Do the work in **your own public GitHub repo**; do not commit secrets or push directly to `main`.
- Capture evidence as you go (commands, screenshots, PR links, commit hashes). You will need it for the write-up.
- When you get stuck, read the hint, then check the official docs before guessing. The point is to build the habit, not to memorize commands.
- **Definition of done:** merged PR with 3+ Conventional Commits; `.gitignore` covering the Node-project list; `.env.example` present; you can narrate `git revert` vs `git reset` unaided.

**References:** `modules/m01-dev-environment-git-github/brief.md`, `tasks.md`, `write-up-template.md`; [Pro Git](https://git-scm.com/book); [GitHub Docs](https://docs.github.com/en/get-started).

---

## Exercise 1 — Set up the toolchain and repo

**Objective:** Create a clean, reproducible starting point for the module.

**Tasks**
1. Install/confirm your toolchain: VS Code, Git 2.x, a Node version manager (nvm/fnm/Volta/nvm-windows), Bruno, and a terminal you are comfortable with.
2. Pin Node with `.nvmrc` set to the cohort version (`24`). Run your version manager’s install/use command and confirm with `node -v`.
3. Create a **public** GitHub repository for this stage. Initialize it locally or clone it; connect the `origin` remote.
4. Configure your Git identity if needed: `git config user.name` and `git config user.email`. Prefer a GitHub no-reply email if you do not want your personal email exposed.

**Self-check**
- [ ] `git --version` and `node -v` work in your terminal.
- [ ] `.nvmrc` contains `24`.
- [ ] `git remote -v` shows your public GitHub repo.
- [ ] `git status` is clean before you start feature work.

**Hint:** If your machine runs a different Node version than `.nvmrc`, trust the version manager (`nvm use` / `fnm use`), not whatever `node -v` happened to show before switching.

---

## Exercise 2 — Learn the Git mental model and add repo hygiene files

**Objective:** Understand where changes live before they become history, and set the repo conventions you will reuse all program long.

**Tasks**
1. Practice the core commands in a scratch change (edit a file, then undo the edit): `status`, `add`, `diff`, `restore`, `commit`, `log`, `stash` / `stash pop`. Use `git status` before and after each step so you can see the transition.
2. Add `.gitignore` covering the Node-project list:
   - `node_modules/`
   - `.env`, `.env.test`
   - `*.db`
   - generated Prisma client (`src/generated/prisma/` or the project’s generated-client path)
   - `dist/`, `coverage/`
   - Include `!.env.example` so the example file stays trackable.
3. Add `.env.example`. It can be comment-only for now — the habit matters more than the content. **Never** commit a real `.env`.
4. Commit these files on a feature branch using a Conventional Commit, e.g. `chore: add node toolchain conventions`.

**Self-check**
- [ ] You can explain, from memory, the difference between working tree, staging area, and commit.
- [ ] `git status` does not show `.env` or `*.db` as trackable when those files exist locally (test with a throwaway file, then delete it).
- [ ] `.env.example` is committed; no real secrets are present.

**Hint:** `git add` selects *what* goes into the next snapshot; `git commit` records that snapshot. If you stage the wrong file, `git restore --staged <file>` unstages it without discarding your working-tree edit.

---

## Exercise 3 — Build `hello-node` on a feature branch

**Objective:** Deliver the lab script through small, reviewable Conventional Commits.

**Tasks**
1. Create a feature branch from `main`, for example `git switch -c feat/hello-node`. Do **not** edit directly on `main`.
2. Create `hello-node.mjs` (or `hello-node.js` if you choose a package setup) that prints a greeting. Keep it dependency-free. Example:

   ```js
   console.log("Hello from Node.js!");
   ```

3. Run it locally: `node hello-node.mjs`. Confirm the output.
4. Commit with a Conventional Commit, e.g. `feat: add hello-node script`.
5. Add at least one more meaningful commit on the same branch (for example `docs: add setup and run instructions` in a README). The merged PR must end up with **3 or more Conventional Commits**.

**Self-check**
- [ ] The script runs and prints the expected greeting.
- [ ] `git log --oneline` shows clear Conventional Commit messages.
- [ ] You worked on a feature branch, not `main`.

**Hint:** A good commit answers one question. “Add the script” and “document how to run it” are different questions; keep them separate.

---

## Exercise 4 — Open a PR, create a conflict, resolve it, and merge

**Objective:** Practice the full collaboration loop, including the uncomfortable part: a real merge conflict.

**Tasks**
1. Push your feature branch and open a pull request into `main`. Write a short PR description: what changed, how to run it, what to review.
2. Deliberately plant a merge conflict:
   - Create a second branch from `main`.
   - Edit the **same line** in `hello-node.mjs` (or the same line in another file) with a different value.
   - Commit, push, open a PR, and merge that second PR first — or merge the branch locally into `main` and push, depending on your workflow.
3. Update your original feature branch with `main` (`git fetch origin && git merge origin/main`, or rebase if you are intentionally practising rebase). Git will report a conflict.
4. Resolve the conflict:
   - Open the conflicted file and read the `<<<<<<<`, `=======`, `>>>>>>>` markers.
   - Decide what the final line should be; remove the markers.
   - `git add <file>` then `git commit` (or continue the rebase).
   - Run the script again to confirm the resolved result.
5. Push the resolution, get the PR to a mergeable state, and merge it. If you have a peer, ask for a review comment; if not, leave a self-review note and record the limitation in your write-up.

**Self-check**
- [ ] The merged PR link opens on GitHub and shows the merge.
- [ ] PR history contains 3+ Conventional Commits.
- [ ] The conflict resolution is visible in commit/history (a merge commit or resolution commit).
- [ ] `main` contains the final script and it runs correctly.

**Hint:** Resolve by choosing the intended outcome, not by blindly accepting “ours” or “theirs.” After resolving, always run the program — a syntactically clean merge can still be a logically wrong one.

---

## Exercise 5 — Verify, explain `revert` vs `reset`, and write it up

**Objective:** Prove the module is done and turn the work into something you can teach.

**Tasks**
1. Run the final verification pass against `tasks.md` and the brief’s Definition of done:
   - Merged PR with 3+ Conventional Commits.
   - `.gitignore` present and covering the full Node-project list.
   - `.env.example` present.
   - `hello-node` runs from `main`.
2. Practice the difference between `git revert` and `git reset` on a throwaway branch or scratch commit:
   - `revert` creates a new commit that undoes a previous commit — safe for shared history.
   - `reset` moves the branch pointer (`--soft` / `--mixed` / `--hard`) — useful locally, dangerous on pushed/shared history.
   Write the explanation **in your own words**, without looking it up while you narrate.
3. Copy `modules/m01-dev-environment-git-github/write-up-template.md` into your output/write-up location and fill every section: What I built, Why it's built this way, How to build it, Concepts worth explaining, What tripped me up, Checkpoint evidence, What I'd do differently.
4. Include concrete evidence: merged PR link, commit list or hashes, conflict-resolution commit, `.gitignore`/`.env.example` presence, and your `revert` vs `reset` explanation.

**Self-check**
- [ ] Every Definition of done checkbox in `brief.md` is satisfied.
- [ ] You can explain `git revert` vs `git reset` aloud, unaided.
- [ ] Your write-up teaches the branch → PR → merge flow using your own example, not just a command list.
- [ ] No secrets, `.env`, or `*.db` files were committed.

**Hint:** If you cannot explain a choice in the write-up, you probably copied a command without understanding it. Go back to `git log --graph --oneline --decorate --all` and narrate what happened.

---

## Stretch (optional)

- Add a second peer review: have someone comment on your PR and respond to the comment before merging.
- Try the same conflict with `git rebase` on a throwaway branch and compare the resulting history to your merge.
- Run `git reflog` after a deliberate local mistake and recover the lost commit.

## Submission checklist

- [ ] Public repo URL
- [ ] Merged PR URL (3+ Conventional Commits)
- [ ] Conflict-resolution evidence (commit/hash or PR history)
- [ ] `.gitignore` and `.env.example` in the repo
- [ ] Completed write-up with your own `revert` vs `reset` explanation
