# Knowledge graph coverage blindspots

Measured on `graphify-out/graph.json` after `graphify update .` on 2026-12-11 (1082 nodes,
1577 edges). These are facts about what the graph can and cannot answer, which matters because
`/evaluate` and `/validate` are told to orient with it.

## `build/` directories are not indexed at all

Every module keeps its runnable code in `output/Mxx-<slug>/build/`, but no node in the graph has
a path containing `/build/` — 0 of 172 distinct source paths, while sibling directories
(`self-paced-work/`, `EVIDENCE.md`) are indexed normally. The extractor treats `build/` as an
artifact directory, like `dist/`.

Consequence: the graph shows module _documents_ and no module _code_. A blast-radius check that
relies on it will report "nothing references this" for exactly the files that implement the
module, which reads like a clean result rather than a missing one.

Workaround: do not use the graph as the only check when a change lands in `build/`. Read the
directory listing, grep for importers (there usually are none — module builds are standalone),
and state in the report that the graph has no code nodes for `build/`.

## `graphify update` only re-extracts code

`graphify update .` refreshes code with an AST pass and needs no LLM, but doc/markdown changes
need `graphify update` plus the assistant-side `/graphify --update` for semantic extraction.
After writing a new `EVIDENCE.md`, its headings appear but its prose relationships do not.

## `.sql` and `.sh` are not extracted

Files without a supported extension are reported as "not classified" and skipped. The M06
build is almost entirely `.sql`, so even outside `build/` it would contribute nothing. A SQL
design is only visible to the graph through the `.md` file that documents it, or through the
Prisma migration that implements it as code.

## What to do instead

- Check blast radius by reading the files and grepping for importers; quote the command.
- Cross-check a schema against its `.prisma` migration structurally (`pragma_table_info`,
  `pragma_foreign_key_list`, `sqlite_master`), not through the graph.
- Say explicitly in `EVALUATE SUMMARY` / `VALIDATE COMPLETE` when the graph was thin for the
  module at hand, so a silent "no edges" is not mistaken for "no coupling".
