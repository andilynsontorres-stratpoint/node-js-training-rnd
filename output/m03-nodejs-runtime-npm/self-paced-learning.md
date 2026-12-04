# M03 Self-Paced Learning — Node.js Runtime & npm

A self-paced lab for Module 3. The point is to *feel* the platform before a framework smooths it
over: stream a large file the way Node wants you to, then hand-roll a tiny HTTP server and notice
every rough edge Express will later remove.

Everything marked **reference** comes from the worked build’s `EVIDENCE.md` (blocks E0–E9) so you can
compare your own numbers. Do the exercises yourself first — do not copy the reference build in this
folder.

## How to use this

- **Time:** ~6 hours (Week 1, Days 4–5 per the brief). The Friday gate is a PR, not a finished
  product.
- **Prereqs:** M02 complete. Read `modules/m03-nodejs-runtime-npm/brief.md` and `tasks.md` first.
- **Rules:** plain modern JavaScript (`.mjs`), Node 24 LTS (`.nvmrc`). No TypeScript, no Express, no
  test framework, no runtime dependencies. Prove behaviour with `node:assert/strict`.
- **Workflow:** your own repo/folder, Node 24 pinned, a feature branch, small Conventional Commits,
  and a pull request. Run every file with `node <file>.mjs`.
- **Data:** never commit the ~100 MB log. Generate it into a git-ignored `data/` folder and keep the
  generator script in the repo.
- **When stuck:** write the smallest failing `node:assert`, read the Node docs for that core module,
  fix one thing, re-run. Hints are below; full solutions are not.

## Learning objectives

By the end you should be able to:

- Explain Node as V8 + libuv + core APIs, and why blocking the single event-loop thread hurts.
- Stream a large newline-delimited file with bounded memory instead of loading it into a string.
- Use core modules deliberately: `node:fs/promises` + streams, `node:path`, `node:util`
  (`parseArgs`), `node:http`, `node:crypto` (`randomUUID`), `process`, and `node --env-file` /
  `--run`.
- Manage npm safely: `package.json`, lockfile, `install` vs `ci`, semver, `audit`, scripts, and
  dependency vetting.
- Describe, from direct experience, what a framework like Express removes.

---

## Exercise 1 — Scaffold and npm hygiene

**Maps to:** tasks `Setup`; `Research` (npm, supply chain, ergonomics).

### Goal

Create a small Node project that is reproducible, readable, and safe to install — and be able to
explain what the lockfile buys you.

### Concepts to review

- `"type": "module"`, the `node:` specifier prefix, `import.meta.dirname` / `import.meta.filename`.
- `package.json`: `name`, `private`, `type`, `engines`, `scripts`, `dependencies` vs
  `devDependencies`.
- Semver ranges `^` and `~`, lockfiles, `npm install` vs `npm ci`, `npm outdated`, `npm audit`.
- Supply-chain hygiene: vet a package before installing, read lockfile diffs, and understand
  lifecycle scripts (`preinstall`/`install`/`postinstall`).

### Steps

1. Create `.nvmrc` (`24`), `package.json` (`"type": "module"`, `engines.node` for 24), `.gitignore`
   (`node_modules/`, `data/`, `.env*`, report output), and `.env.example`.
2. Add scripts you will actually use: `gen:log`, `log-report`, `server`, `verify`. Run one through
   `node --run <script>`.
3. Generate the lockfile, then confirm a clean install works with `npm ci`. Do **not** add runtime
   dependencies for this module.
4. Write down, in your own notes: what `npm ci` guarantees that `npm install` does not, what a
   lockfile diff means, when you would use `^` vs `~`, and what you check before installing a
   package.

**Reference (E0, E1, E6):** Node `v24.22.3`, npm `11.19.1`, lockfileVersion `3`; `npm ci` reported
`up to date in 4s`; `npm ls --all` showed only the root with `(empty)`; `npm audit` reported
`found 0 vulnerabilities`. The first offline `npm install --package-lock-only` took 9 minutes while
the registry was unreachable — with normal connectivity it is seconds.

### Self-check

- [ ] `node -v` shows Node 24 through `.nvmrc` (`nvm use`).
- [ ] `npm ci` succeeds from the committed lockfile.
- [ ] `data/` and `.env*` are ignored; `.env.example` is committed.
- [ ] You can explain `install` vs `ci`, and `dependencies` vs `devDependencies`.

**Done when:** a clean checkout installs with `npm ci` and you can defend why the lockfile is
committed.

### Stretch

In a throwaway temp directory (not your project), install a small package, inspect its lockfile diff
and any lifecycle scripts, then delete the directory. Record what you would look for before trusting
it.

---

## Exercise 2 — Generate the log and stream it

**Maps to:** tasks `Build` — “stream the log file (don’t load it fully into memory)”; `Verify` —
“the CLI genuinely streams the file”.

### Goal

Create a deterministic ~100 MB newline-delimited log generator, then turn byte chunks into lines
without ever holding the whole file.

### Concepts to review

- `node:fs` streams and `node:stream/promises` `pipeline`.
- Why streams exist: backpressure, chunk boundaries, bounded memory.
- `StringDecoder` (or careful buffer handling) for UTF-8 characters split across chunks.
- A line can start in one chunk and end in the next; the final line may have no trailing newline.

### Steps

1. Write `scripts/generate-log.mjs` that writes access-log-style records (timestamp, method, status,
   path, latency) to `data/access.log` or a path you pass. Make it deterministic with `--seed` and
   configurable with `--mb`.
2. Generate a 1 MB file first and inspect a few lines. Confirm the same seed reproduces the same
   file, then generate ~100 MB.
3. Write `src/lib/line-stream.mjs` (or equivalent): a `Transform` that emits one string per line.
   Handle a line split across chunks and flush the final partial line.
4. Write a pure aggregation module: counts by status code and class, methods, unique paths, latency
   total/max/average, time range, malformed-line count. Keep parsing/aggregation separate from I/O.

**Reference (E2):** 1 MB → `23,161 lines · 1,048,588 bytes` in 18 ms; 100 MB →
`2,315,293 lines · 104,857,623 bytes` in 1110 ms, seed 42. The fixture used for checks includes a
CRLF line and a final line without a newline (E4).

### Self-check

Write a tiny script that feeds your splitter chunks that deliberately break a line and a multi-byte
character across the boundary:

```js
import assert from "node:assert/strict";
// Feed chunks that split a line (and a UTF-8 char) across the boundary.
// Assert you get the exact lines back, including the final line with no trailing newline.
```

- [ ] The generator is deterministic for the same seed.
- [ ] A line split across two chunks is counted once — not twice, not dropped.
- [ ] Your 1 MB run produces the counts you predicted.

**Done when:** the splitter passes the chunk-boundary assertions and the aggregator is pure (no file
I/O inside it).

### Stretch

Add a `--max-line-length` guard and decide (then assert) what happens to a malformed or absurdly long
line: count it, reject it, or fail the run.

---

## Exercise 3 — `log-report` CLI with `parseArgs`

**Maps to:** tasks `Build` — “accept options via `parseArgs`”, “write its aggregated counts out as a
JSON report”; `Verify` — checkpoint evidence.

### Goal

Turn the streaming aggregator into a usable CLI with clear options, honest exit codes, and a JSON
report you can defend.

### Concepts to review

- `node:util` `parseArgs` (types, defaults, `allowPositionals: false`, `--help`).
- `process.argv`, `process.exitCode` / `process.exit`, stdout vs stderr.
- `node:path` for resolving paths; `node:fs/promises` for writing the report.

### Steps

1. Create `src/cli.mjs`. Options: `--file` (required), `--out` (default `report.json`), `--top`
   (default 10), `--help`.
2. Exit **2** for usage errors, **1** for runtime failures (missing/unreadable input) and **0** on
   success. Errors to stderr, the human summary to stdout.
3. Write a JSON report with at least: source path, bytes/lines, valid/malformed counts, status
   counts, top paths, and timing/memory fields you can defend.
4. Run it on the 100 MB file and record the command, exit code, summary and report shape.

**Reference (E3):** on 100 MB the CLI printed
`2,315,293 lines (2,315,293 valid, 0 malformed) in 0.79s · 2,914,305 lines/s · 100.0 MB read` and
wrote the report with `peak RSS 87.4 MB`. On 1 MB it reported `0.02s · 1,266,990 lines/s`.

### Self-check

- [ ] `node src/cli.mjs --help` exits 0 and prints usage.
- [ ] Missing `--file` exits 2 with a clear stderr message.
- [ ] A missing input file exits 1 — a clean error, not a raw stack-trace dump.
- [ ] The report JSON contains the same counts you asserted on the small fixture.

**Done when:** the CLI runs green on the 100 MB file and the report is valid JSON matching your
fixture assertions.

### Stretch

Make `--out -` write the JSON report to stdout and move the summary to stderr, so the CLI composes in
pipes — a very Node-ish habit.

---

## Exercise 4 — Prove the memory behaviour

**Maps to:** tasks `Verify` — “check its memory behavior on the full ~100 MB file, not just
correctness on a tiny sample”.

### Goal

Show, with evidence, that streaming used bounded memory and a naive `readFile` did not.

### Concepts to review

- `process.memoryUsage()` / `process.resourceUsage()`.
- V8 heap caps: `node --max-old-space-size=64`.
- What RSS means versus heap used, and why one number is not enough.

### Steps

1. Sample `process.memoryUsage()` inside the CLI (periodically, keeping the max) and put the peak in
   the report. Do not sample so aggressively that you change the result.
2. Write a deliberately naive `scripts/naive-readfile.mjs` that reads the whole file with
   `readFile` and computes the same counts.
3. Run both against the 100 MB file. Then run both with `--max-old-space-size=64`.
4. Record a table: wall time, max RSS, heap used, exit code. On macOS, cross-check with
   `/usr/bin/time -l`.

**Reference (E5)** — same 104,857,623-byte file, 2,315,293 lines:

| Run | Heap cap | Outcome |
| --- | --- | --- |
| streaming CLI, `/usr/bin/time -l` | default | 0.84 s real, 101040128 bytes max RSS, report written |
| streaming CLI | `--max-old-space-size=64` | exit 0, 87.6 MB peak RSS |
| naive `readFile` | default | 0.69 s, 407.2 MB RSS at exit, 432766976 bytes max RSS |
| naive `readFile` | `--max-old-space-size=64` | exit 134 (OOM) |

### Self-check

- [ ] The streaming CLI completes on the 100 MB file.
- [ ] The naive script uses substantially more memory, or fails under the 64 MB heap cap.
- [ ] Your evidence has real numbers — not “it used less memory”.

**Done when:** your table shows the streaming run surviving a cap under which the naive run dies,
and you can explain why the naive run may still be faster in wall clock (E5: 0.69 s vs 0.79–0.84 s —
the win is memory, not speed).

### Stretch

Explain why a smaller *heap* can sit inside a larger *RSS* (E5: 87.6 MB peak RSS under a 64 MB heap
cap). Put the answer in your write-up.

---

## Exercise 5 — Bare `node:http` server (and the Express-pain reflection)

**Maps to:** tasks `Build` — “bare `node:http` server with three JSON endpoints, hand-rolling routing
and body parsing”; `Verify` — “explain what Express would remove pain from”; `Write-up`.

### Goal

Build a tiny JSON API with no framework, so you know exactly what Express will later automate — and
name the friction you actually felt.

### Concepts to review

- `node:http` `createServer`, request/response objects, status codes and headers.
- Manual routing: method + pathname; `new URL(req.url, base)`; trailing-slash normalisation.
- Manual body parsing: collect chunks, enforce a byte limit, `JSON.parse`, content-type checks.
- `node:crypto` `randomUUID()` for ids and request IDs.
- `process` signals: graceful `SIGINT`/`SIGTERM` shutdown.
- Config read once at startup and fail-fast validation.

### Steps

1. Create `src/server.mjs`, splitting `handler.mjs` / `config.mjs` / `store.mjs` so the handler can be
   tested on port 0. Seed an in-memory `Map` with a couple of tasks.
2. Implement exactly three JSON endpoints:
   - `GET /health` → 200 with a small status payload.
   - `GET /tasks` → 200 with the task list and count.
   - `POST /tasks` → 201 with the created task; reject bad input with 4xx.
3. Hand-roll the hard parts: 404 for unknown paths, 405 with an `Allow` header for the wrong method,
   400 for invalid JSON / array / empty body, 415 for a wrong content type, 413 for an oversize body.
   Return one consistent `{ "error": { "code", "message" } }` shape.
4. Add `x-request-id`: echo a safe inbound value or generate a UUID. Add graceful shutdown that closes
   the listener and exits cleanly.
5. Read `PORT` and `LOG_LEVEL` from env once at startup; support `node --env-file`.
6. **Reflection:** make a table of the pains you actually hit (routing, body parsing, content-type
   checks, error shape, 404/405, request IDs, shutdown, validation). For each, write the one-line
   Express equivalent you expect to learn later. Do not install Express.

**Reference (E4, E7):** the live server answered `GET /health` 200, `GET /tasks` 200 with
`count: 2`, `POST /tasks` 201, and a `text/plain` POST with 415. `SIGTERM` produced
`SIGTERM received — closing listener` / `server closed` and exit 0; `PORT=abc` failed fast with
`exit=1`; `node --env-file` served health 200 and shut down cleanly on `SIGINT`.

### Self-check

```js
// With the server on an ephemeral port (port 0), use global fetch and node:assert:
assert.equal((await fetch(`${base}/health`)).status, 200);
assert.equal((await fetch(`${base}/tasks`)).status, 200);
assert.equal((await fetch(`${base}/tasks`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ title: "Ship M03" }),
})).status, 201);
assert.equal((await fetch(`${base}/nope`)).status, 404);
```

- [ ] All three endpoints respond with JSON and the correct status codes.
- [ ] Bad input gets a 4xx with your error shape — the process never crashes.
- [ ] `Ctrl+C` / `SIGTERM` triggers a clean shutdown message and exit.
- [ ] You can name at least five concrete pains from the bare server.

**Done when:** all three endpoints work, the error paths are asserted, shutdown is clean, and your
pain table has five or more rows with Express equivalents.

### Stretch

Turn the checks into a `node:assert` smoke script (`scripts/verify.mjs`) that starts the server on
port 0, runs CLI-as-child-process plus HTTP checks, and closes it. This is not a test framework —
it’s proof. The reference suite is 26 checks (E4).

---

## Final deliverable — the write-up

This is not a numbered exercise, but it closes the module.

1. Fill `modules/m03-nodejs-runtime-npm/write-up-template.md` in your own words.
2. Cite real evidence: the 100 MB unit counts and timings (E3), the memory table (E5), the server
   responses and shutdown (E7), and the merged PR links/commits (E9).
3. Write the “teach the next trainee” section: how to stream a 100 MB file without lying to yourself
   about memory.

## Submission checklist

- [ ] Public repo with `.nvmrc`, `.gitignore`, `.env.example`, lockfile, generator, CLI, server.
- [ ] `log-report` CLI streams the 100 MB log and writes a JSON report.
- [ ] Memory evidence recorded for streaming vs naive on the full-size file (with a heap cap).
- [ ] Bare `node:http` server exposes `GET /health`, `GET /tasks`, `POST /tasks`.
- [ ] Both programs merged to `main` through PRs (Week 1 Friday gate).
- [ ] Write-up completed with real evidence and an Express-pain explanation.
