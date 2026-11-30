# M02 validate retro — async toolkit

Date: 2026-12-01 · Stage: M02 Modern JavaScript & Async/Await · Repo:
[andilynsontorres-stratpoint/m02-async-toolkit](https://github.com/andilynsontorres-stratpoint/m02-async-toolkit)

## Criteria outcome

All Definition-of-done items pass on merged `main` (`0564d22`): 12/12 `node:assert` self-checks,
timing comparison asserted and recorded on Node 24.22.3 and Node 26.13.0, event-loop ordering
predicted and asserted, write-up complete, PR #1 and PR #2 merged with Conventional Commits.

## Fixed during validation

- `mapLimit` resolved with holes when a task threw `undefined` or `null` (sentinel-vs-flag bug).
  Fixed with a boolean `failed` flag and pinned by a new self-check in PR #2.
  Pattern written up in `knowledge/patterns/async-pitfalls.md`.

## Backlog

- **No graph backend still.** `graphify-out/graph.json` and `.codegraph/codegraph.db` are both
  absent, so blast-radius checks remain best-effort across Day 0 and M02. Run `/graphify .` if the
  project wants graph evidence.
- **Parent-repo write-up is uncommitted.** `output/m02-modern-javascript-async-await/write-up.md`
  exists locally but is not committed; the nested repo is untracked in the parent, as with M01.
  Commit via the normal `/commit` flow together with the two `knowledge/` files.
- **Node 24 is now installed locally** via nvm (`v24.22.3`), so future modules can run on the pinned
  LTS instead of the machine default `v26.13.0`. Use `nvm use 24` (or `nvm use` with `.nvmrc`).
  Earlier retros said Node 24 was unavailable; that is no longer true.
- **Per-utility commits needed staged reconstruction.** Because the toolkit was authored as one
  finished file, one commit per utility was produced by rebuilding the file in four verified stages.
  For M04's TypeScript port, build file-by-file or accept two commits (`feat:` + `test:`) instead.
- **Timing jitter is real.** The first Node 24 round showed only 1.5× faster because one parallel
  request was slow; the median across three rounds held at 3.5×. Keep the median-based assertion.
