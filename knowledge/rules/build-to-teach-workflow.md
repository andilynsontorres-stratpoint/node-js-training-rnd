# Build-to-Teach module workflow (E→P→A→V)

Contract for how an agent completes any training module in this repository. It encodes
`docs/build-to-teach-framework.md`: the system and the teaching material are produced by the same
person from the same work, with the build coming first because material is a derivative of evidence.

## Ordering rule

**Build → capture → teach → verify → commit.** Never invert it.

Teaching material written before the build describes imagined behaviour. Teaching material written
without captured output invents numbers. Teaching material never re-run in a fresh folder is prose
that does not execute. Each of those turns validation into a prose review instead of an evidence
check.

## Stages, artifacts, gates

| # | Stage | Command | Writes | Gate before next stage |
| --- | --- | --- | --- | --- |
| 0 | Context | (automatic) | nothing | brief + tasks read; scope, DoD, constraints quoted |
| 1 | Evaluate | `/evaluate Mxx` | nothing | `EVALUATE SUMMARY` printed; do not plan or code yet |
| 2 | Plan | `/plan` | nothing | blueprint approved by the user (explicit) |
| 3 | Apply | `/apply` | build repo + `EVIDENCE.md` | every task self-check passes on the pinned runtime |
| 4 | Validate | `/validate` | fixes + `knowledge/retros/Mxx-validate.md` | zero BLOCKER / FIX NOW; backlog logged |
| 5 | Teach | "build the teaching material" | `write-up.md`, `self-paced-learning.md` | every claim/number traceable to `EVIDENCE.md` |
| 6 | Verify teach | "follow the material" | `self-paced-work/`, `VALIDATION.md` | all exercises run green in the fresh folder |
| 7 | Commit | `/commit` | git commits | only on explicit request |

Stage 4 is not optional before stage 5. Stage 6 is not optional before declaring the material done.

## Module output layout

```
output/Mxx-<slug>/
├── build/                      # the build — every runnable file lives here
├── EVIDENCE.md                 # verbatim commands + outputs, appended per task during /apply
├── write-up.md                 # trainee deliverable (module template headings)
├── self-paced-learning.md      # teach-next-cohort exercises derived from EVIDENCE.md
├── VALIDATION.md               # evidence that the material itself runs
└── self-paced-work/            # learner solution used to verify the material
```

Nothing runnable sits at the module root: the build is always inside `build/`, and the documents
next to it are the only things a reader has to distinguish. When a module's build already lives
elsewhere in the repo (M05 builds on `task-api/`), the module folder holds artifacts only and says
so in `output/README.md`.

The build may be a nested repository. Do not `git add` it into the parent: that stores a gitlink
without `.gitmodules`. Decide explicitly between leaving it untracked (default, link it from the
write-up), a real submodule, or a subtree.

## EVIDENCE.md rules

Append one block per completed task, as the task finishes (not at the end):

```md
## <task id> — <task name>
- when: 2026-12-03T10:12Z · runtime: Node v24.22.3
- command: `node async-toolkit.mjs`
- exit: 0
- output:
<verbatim output, including timings and ✓ lines>
```

Rules:

- Paste real output. No retyped, rounded, or remembered numbers.
- Record failures too — they are the material's "what tripped me up" section.
- Note the runtime for anything timing-related; record the pinned runtime and the machine default
  when they differ (`nvm use 24` vs `node`).
- Evidence must be reproducible by the exact command written down.

## Teaching-artifact rules

`self-paced-learning.md`:

- 1–5 exercises, each mapped to task IDs from `modules/Mxx/tasks.md`.
- Each exercise: goal, concepts to review, steps, a self-check, done criteria, stretch.
- Do not ship a reference solution. Hints are allowed; answers are not.
- Every command block must be one that stage 6 actually ran.

`write-up.md`:

- Follow `modules/Mxx/write-up-template.md` headings exactly.
- Link the PRs and commits from the build repo.
- Cite real numbers; never "it was faster" without the measured values.

If the build changes after the material exists (API fix, new check, different numbers), stage 5 and
stage 6 must be rerun for the affected parts and the material must cite the new commit.

## Validation gates

- Code checks run on the pinned runtime (`.nvmrc`); record the version.
- `node:assert` (or the module's declared test tool) must be the proof, not visual inspection.
- Material verification runs in `self-paced-work/` with no reference-build import; if a learner would
  need a file outside the material, the material is incomplete.
- Any claim that cannot be traced to `EVIDENCE.md` or a re-run is removed, not "checked".

## Refusals

If asked to: write material first, skip validation, fabricate output, or commit without a request —
state the ordering conflict and propose the correctly ordered next step. Do not silently reorder the
pipeline.

## Canonical instruction template

```
Module Mxx. Follow the E→P→A→V cycle and knowledge/rules/build-to-teach-workflow.md:
1. /evaluate mxx-<slug>
2. /plan — wait for my approval
3. /apply — append real command output to output/Mxx-<slug>/EVIDENCE.md after each task
4. /validate — fix blockers/fix-nows, log backlog to knowledge/retros/mxx-validate.md
5. Build write-up.md and self-paced-learning.md from EVIDENCE.md only
6. Run every material command in self-paced-work/ and write VALIDATION.md
7. Stop. Do not commit until I say /commit.
```
