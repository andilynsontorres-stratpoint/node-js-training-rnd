# M03 validate retro — `log-report` CLI + bare `node:http` server

Date: 2026-12-04 · Stage: M03 Node.js Runtime & npm · Repo: [andilynsontorres-stratpoint/m03-log-report-http](https://github.com/andilynsontorres-stratpoint/m03-log-report-http)

## Criteria outcome

All Definition-of-done items pass on merged `main` (`b584db1`): `node scripts/verify.mjs` reports **26/26** `node:assert` checks on Node v24.22.3, the CLI streams the 100 MB generated file (0.79 s, ~101 MB max RSS, succeeds with `--max-old-space-size=64`), the naive `readFile` control uses ~433 MB max RSS and exits 134 (OOM) under the same cap, both programs landed by merged PRs ([PR #1](https://github.com/andilynsontorres-stratpoint/m03-log-report-http/pull/1), [PR #2](https://github.com/andilynsontorres-stratpoint/m03-log-report-http/pull/2)), and the README explains specifically what Express would remove.

## Fixed during validation

- **Friday gate initially blocked by network/auth**: at Apply time GitHub and the npm registry were unreachable, so local branch→merge-commit history existed but no remote PRs. During Validate the network/auth recovered; created the public repo, pushed both branches, opened and merged both PRs, reset local `main` to the remote merge commit, re-ran all 26 checks and appended `EVIDENCE.md` E9. No code defect was involved.
- README now links both merged PRs (it previously described them as pending); mirror in `output/m03-nodejs-runtime-npm/` was refreshed from merged `main`.

## Backlog

- **No graph backend still**: `graphify-out/graph.json` and `.codegraph/codegraph.db` are both absent, so blast-radius checks remain best-effort across Day 0, M02 and M03. Run `/graphify .` if the project wants graph evidence.
- **npm registry demos could not be fully captured in the build evidence**: `npm audit`/`npm outdated` ran with `--offline` against a zero-dependency tree; live semver-range, lifecycle-script and supply-chain demos are documented from the locked manifest rather than real output. During self-paced validation the registry was reachable and a live temp install of `is-number@7.0.0` was exercised (no lifecycle scripts); the build block still records the offline run honestly.
- **Curriculum-repo artifacts**: `output/m03-nodejs-runtime-npm/` (including `EVIDENCE.md`, the mirror and the teaching artifacts) was committed in `aed6e6e`; the pre-existing `.gitignore` hunk (`.opencode/`, `opencode.json`) is unrelated and untouched.
- **Stages 5–6 complete**: `write-up.md`, `self-paced-learning.md` (five exercises), the independent `self-paced-work/` learner solution and `VALIDATION.md` were produced from `EVIDENCE.md`. The learner suite reports **28/28** checks on Node v24.22.3. Validation found and fixed one real defect in the `--max-line-length` guard (it initially checked only the carry buffer, not completed lines).
