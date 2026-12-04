# M03 Write-Up — Node.js Runtime & npm

Captured commands and run-specific numbers below come from `EVIDENCE.md` (blocks E0–E9); the block
reference is shown so the claim can be re-run. Explanations are my own.

## What I built

A streaming `log-report` CLI and a bare `node:http` server, both merged to `main` by pull request in
the public repo `andilynsontorres-stratpoint/m03-log-report-http`:

- **PR #1** — `feat: add bare node:http task server` — merged as `b584db1` (E9)
- **PR #2** — `feat: add streaming log-report CLI` — merged as `11c6f73` (E9)

The build runs on Node **v24.22.3** (npm 11.19.1), plain ESM `.mjs`, with **zero runtime
dependencies** — no Express, no test framework, no database (E0, E1). The lockfile is
`lockfileVersion: 3` and `npm ci` completed from it (E1).

- **CLI** (`src/cli.mjs`, `src/lib/line-stream.mjs`, `src/lib/report.mjs`): reads a
  newline-delimited access log, parses it as a stream, aggregates method/status/path/latency counts
  and writes a JSON report. On the reference 100 MB file it processed **2,315,293 lines in 0.79 s**
  at **2,914,305 lines/s** and reported **87.4 MB peak RSS** (E3).
- **Server** (`src/config.mjs`, `src/store.mjs`, `src/handler.mjs`, `src/server.mjs`): exactly three
  JSON endpoints — `GET /health`, `GET /tasks`, `POST /tasks` — with hand-written routing, body
  parsing, one error envelope, request IDs and graceful shutdown (E4, E7).

A `node:assert` suite proves both programs: **`All 26 M03 self-checks passed.`** (E4).

## Why it's built this way (key decisions)

- **Streaming, not loading.** `src/lib/line-stream.mjs` is a `Transform` that turns byte chunks into
  lines, carries a partial line across chunk boundaries and flushes a final line with no trailing
  newline. Nothing holds the whole file; the report only keeps counters and a bounded top-N map.
- **What loading fully would have done.** The deliberately naive `scripts/naive-readfile.mjs` reads
  the same file into a string: on the default heap it peaked at **407.2 MB RSS at exit** and
  **432766976 bytes (~433 MB) maximum RSS**. Under `--max-old-space-size=64` it **exited 134**
  with an allocation-failure GC dump (E5). In a container with a memory limit that is an OOM kill,
  not a slow run.
- **Deterministic data, ignored output.** `scripts/generate-log.mjs` is seeded (`--seed 42`) and
  size-configurable (`--mb`); it wrote **23,161 lines / 1,048,588 bytes** for 1 MB and
  **2,315,293 lines / 104,857,623 bytes** for 100 MB (E2). `data/` is git-ignored, so the large file
  is never committed (E2).
- **Hand-rolled routing.** Every request is `req.method` plus a parsed pathname. Trailing slashes
  are normalised (`/tasks/` still routes), unknown paths are **404**, and a known path with the
  wrong method is **405 with an `Allow` header** (E4).
- **Hand-rolled body parsing.** The handler collects chunks under a fixed byte cap, then checks
  content type, parses JSON and validates the shape. Wrong content type → **415**; invalid JSON, a
  JSON array or an empty body → **400 `BAD_JSON`**; an oversize body →
  **413 `BODY_TOO_LARGE`**; a missing or 121-character title → **400 `VALIDATION_ERROR`** (E4).
- **One error envelope.** Every failure uses `{ "error": { "code", "message" } }` with a stable code,
  so a client has one shape to parse (E4, E7).
- **Request IDs as headers.** A safe inbound `x-request-id` is echoed; an unsafe one is replaced
  with a generated UUID (E4).
- **Graceful shutdown and fail-fast config.** `SIGTERM`/`SIGINT` close the listener and exit 0; an
  invalid `PORT` fails before listening with a message and **exit 1** (E7).
- **Zero dependencies.** npm skills were exercised with a real lockfile: `npm ci` (up to date in
  4 s), `npm ls --all` showing an empty tree, `npm audit` finding **0 vulnerabilities**, and
  `node --run log-report` running the CLI (E1, E6).

## How to build it (teach it to the next trainee)

1. **Scaffold.** `.nvmrc` with `24`, `package.json` with `"type": "module"` and
   `engines.node: ">=24 <25"`, scripts for `gen:log`, `log-report`, `server`, `verify`, plus
   `.gitignore` and `.env.example`. Generate the lockfile and confirm `npm ci` from a clean checkout
   (E1).
2. **Generate a fixture.** Write `scripts/generate-log.mjs` so it is deterministic and lets you pick
   a size. Generate a 1 MB file first so iteration is fast, then the ~100 MB file (E2).
3. **Split bytes into lines.** Implement a `Transform` with `StringDecoder` (so a multi-byte UTF-8
   character split across chunks is not corrupted), a carry buffer for a partial line, and a
   `flush()` that emits the final line without a trailing newline (E2, E4).
4. **Aggregate in a pure module.** Keep parsing out of the I/O layer: counts by status code and
   class, methods, unique paths with a stable top-N order, latency total/max/average, time range and
   malformed-line count (E4).
5. **Wrap it in a CLI.** Use `parseArgs` with `--file`, `--out` and `--top`. Exit **2** for usage
   errors, **1** for runtime failures (missing file) and **0** on success; print to stderr and keep
   the summary on stdout (E3).
6. **Prove the memory claim.** Sample `process.memoryUsage()` inside the CLI, write the naive
   `readFile` control, run both on the 100 MB file, then re-run both with
   `--max-old-space-size=64`. Cross-check with `/usr/bin/time -l` on macOS (E5).
7. **Build the server.** Validate env once (`PORT`, `LOG_LEVEL`), seed an in-memory `Map`, and write
   a handler that does routing, body parsing, the error envelope and request IDs. Add connection
   timeouts (the live responses show `Keep-Alive: timeout=5`) and `SIGINT`/`SIGTERM` shutdown (E7).
8. **Verify with `node:assert`, not inspection.** Run the CLI as a child process; start the server
   on port 0 and hit it with global `fetch`. Cover success paths and every 4xx/5xx path you can
   (E4).
9. **Merge by PR.** Work on a branch, open a PR, merge to `main`, then record the PR URL and merge
   commit. Keep the branch → PR → merge habit (E8, E9).

**The one-line lesson:** do not trust “it streams” from reading the code. Prove it with a heap cap
and a deliberately naive control that fails under the same cap (E5).

## Concepts worth explaining

**Streams and backpressure.** A stream is a small moving window over data instead of the whole data
in memory. `readable` chunks arrive, your `Transform` turns them into lines, and `pipeline` applies
backpressure so a fast producer cannot outrun a slow consumer. The tricky parts are real: a line can
straddle two chunks, and a UTF-8 character can be split mid-byte, which is why `StringDecoder` and a
carry buffer matter. The payoff is measured, not asserted: the streaming CLI peaked around
**101 MB max RSS** (mostly the Node baseline) and still finished under a 64 MB V8 heap cap, while
the naive string read reached **~433 MB max RSS** and died under that same cap (E5).

**The event loop and the thread pool.** JavaScript runs on one thread; blocking that thread blocks
every request. Async file I/O is handed to libuv’s thread pool, and the event loop resumes your
continuation when a chunk is ready. That is why streaming yields between chunks instead of freezing
the process, and why CPU-heavy parsing still costs loop time. `--max-old-space-size` only caps the
V8 heap — the naive script’s OOM at 64 MB shows the heap filling because the whole file became a
string. The streaming run’s higher *RSS* with a smaller *heap* also shows why you record both
numbers (E5). RSS counts the whole process — the V8 heap, native allocations, libuv buffers, stacks
and mapped libraries — so capping the JavaScript heap at 64 MB does not cap RSS; the baseline plus
buffers can still sit above the cap while the heap stays below it.

## What tripped me up

- **Two genuine test failures** (E4). First, `SyntaxError: Unexpected reserved word` at
  `await stat(...)` because the callback passed to `check()` was not `async`. Second, a hand-written
  expectation of 3 `/tasks` lines was wrong — the fixture also has a `POST /tasks` line, so the
  correct count is 4. The checker was right; the expectation was fixed.
- **The bare server hurts in specific places** (E4, E7): draining an oversize body while still
  answering 413, choosing 404 vs 405 and adding `Allow`, rejecting a JSON array or empty body as
  `BAD_JSON`, normalising a trailing slash, validating inbound request IDs, and getting
  `SIGINT`/`SIGTERM` shutdown right.
- **The naive control was faster in wall clock** (E5): 0.69 s versus 0.79–0.84 s for streaming. The
  win is bounded memory, not throughput — say that plainly instead of claiming streaming is faster.
- **Offline npm was slow** (E1). With the registry unreachable, the first
  `npm install --package-lock-only` took 9 minutes; the lockfile was still produced and `npm ci`
  followed in 4 seconds.
- **The Friday-gate PRs were blocked mid-apply** (E8). Network and auth were unavailable when the
  build finished, so the history was only local. Nothing was fabricated: the deviation was recorded
  in E8, then resolved during validation by creating the public repo, pushing both branches, and
  merging PR #1 and PR #2 (E9).
- **No graph blast-radius check** was possible because neither `graphify-out/graph.json` nor
  `.codegraph/codegraph.db` exists in this project; the check was skipped and recorded rather than
  faked (`EVIDENCE.md` intro).

## Checkpoint evidence

- **Both programs merged by PR:** PR #1 → `b584db1` (HTTP server), PR #2 → `11c6f73` (CLI) (E9).
- **Full self-check suite:** `node scripts/verify.mjs` →
  `All 26 M03 self-checks passed.` (E4, and again on merged `main` in E9).
- **CLI on the full 100 MB file:** 2,315,293 lines, 0.79 s, 2,914,305 lines/s, 100.0 MB read, 87.4 MB
  peak RSS (E3); `/usr/bin/time -l` cross-check: 0.84 s real, 101040128 bytes max RSS (E5).
- **Streaming under a 64 MB heap cap:** exit 0, 87.6 MB peak RSS (E5).
- **Naive `readFile`:** 407.2 MB RSS at exit, 432766976 bytes max RSS; exit **134** under the
  same 64 MB cap (E5).
- **Server endpoints:** `GET /health` 200, `GET /tasks` 200 with `count: 2`, `POST /tasks` 201, and a
  `text/plain` POST rejected with 415 (E7).
- **Lifecycle:** `SIGTERM` → clean close, exit 0; `PORT=abc` → fail-fast, exit 1; `node --env-file`
  → health 200, clean `SIGINT` shutdown (E7).

## What I'd do differently

- Generate the lockfile with connectivity available, so the first install is seconds instead of the
  9-minute offline run (E1).
- Build the `node:assert` suite alongside each piece rather than at the end; both Apply-time failures
  (a non-async callback and a wrong expected count) would have surfaced earlier (E4).
- Add `--out -` so the report can be piped to stdout (the material’s stretch goal).
- Add a `--max-line-length` guard with an asserted policy for absurd lines (the other stretch goal).
- Run `/graphify .` so this module (and the earlier ones) can have a real blast-radius check instead
  of a skipped one.
- Confirm GitHub connectivity and auth before starting the build, so the PR gate is not discovered to
  be blocked at the end (E8, E9).
