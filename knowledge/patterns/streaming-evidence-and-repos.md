# Streaming CLI evidence and out-of-tree module repos (M03)

## Proving "genuinely streams" without a profiler

Two commands make the claim falsifiable on any machine:

1. `node --max-old-space-size=64 src/cli.mjs --file <100MB log> --out report.json` — if the program loaded the file into a string or array, this fails with V8 heap OOM.
2. `node --max-old-space-size=64 scripts/naive-readfile.mjs --file <same log>` — a deliberate `readFile`-based control that *should* fail, showing the cap is meaningful.

Capture `process.memoryUsage()` samples inside the streaming CLI and `/usr/bin/time -l` on macOS for a cross-check. Note the honest trade-off: the naive run can be slightly *faster* in wall clock; the win is bounded memory, not throughput. Record both numbers, never just "streaming is faster".

## Line splitting across chunk boundaries

Use `node:string_decoder`'s `StringDecoder` and a `Transform` with `readableObjectMode`:

- `chunk.toString("utf8")` can split a multi-byte character at a chunk boundary; `StringDecoder` holds the partial bytes.
- A newline may fall in the next chunk; keep a `remainder` string and flush any final partial line in `flush()`.
- Bound `remainder` length so one giant line cannot grow memory without limit.

## Out-of-tree module repos

For training modules, build in a sibling repo (`../m0x-<slug>/`) with its own git history and public remote, then mirror final sources into `output/M0x-*/build/`. Keep `data/`-style generated fixtures git-ignored. This matches the M01/M02 convention and avoids nested-repo gitlinks and parent `.gitignore` churn. `knowledge/rules/build-to-teach-workflow.md` permits a nested repo but does not require one.

## Offline npm in this environment

`npm ci --offline --no-audit --no-fund` works for a zero-dependency tree. A first `npm install --package-lock-only --offline` took 9 minutes while the registry was unreachable; generate the lockfile when connectivity is available if possible. `npm audit --offline` and `npm outdated --offline` exit 0 on an empty dependency tree but are not a substitute for a live registry audit.
