# M03 Self-Paced Material — Validation

Validated on **2026-12-04** by running every command in
`output/m03-nodejs-runtime-npm/self-paced-learning.md` against the independent learner solution in
`output/m03-nodejs-runtime-npm/self-paced-work/`.

The material was **not** checked by reading the reference build. The learner solution is a separate
implementation: plain ESM, no Express, no test framework, zero runtime dependencies, behaviour
proved with `node:assert/strict`. Numbers below are from this validation run, not copied from the
worked build's `EVIDENCE.md`.

## Environment

| Item | Value |
| --- | --- |
| Node.js | **v24.22.3** (`nvm use 24`, `.nvmrc` = `24`) |
| npm | **11.19.1** |
| OS / shell | macOS (darwin), zsh |
| Working directory | `output/m03-nodejs-runtime-npm/self-paced-work/` |
| Runtime dependencies | none (`npm ls --all` → `(empty)`) |
| Log fixture | 100 MB, git-ignored in `data/` |
| Verification suite | 28 `node:assert` checks |

Operational finding: a fresh shell resolved Node **v26.13.0** until `nvm use 24` was run. Installing
under v26 emitted `EBADENGINE` for `>=24 <25`; the same command under Node 24 passed. The material's
first step (`nvm use 24`) is therefore necessary, not decorative.

## Result summary

| Exercise | Material command(s) | Exit | Result |
| --- | --- | --- | --- |
| 1 — scaffold / npm | `npm install`, `npm ci`, `npm ls`, `npm audit`, `node --run` | 0 | lockfile v3, empty dependency tree, 0 vulnerabilities |
| 1 — stretch | temp install of `is-number@7.0.0` | 0 | no install scripts, lockfile v3, temp removed |
| 2 — generator | `node scripts/generate-log.mjs --mb 1`, then default 100 MB | 0 | deterministic 1 MB and 100 MB files |
| 2 — stream | chunk-boundary assertions in `scripts/verify.mjs` | 0 | split line + split UTF-8 character + CRLF + final line pass |
| 3 — CLI | `--help`, 1 MB run, 100 MB run, bad usage, missing file | 0 / 2 / 1 | correct exit codes, report written |
| 3 — stretch | `--out -`, `--max-line-length` | 0 / 0 / 1 | JSON to stdout; over-long line rejected |
| 4 — memory | streaming vs naive `readFile`, default and 64 MB heap | 0 / 0 / 0 / 134 | streaming bounded; naive OOMs at 64 MB |
| 5 — server | live `curl` endpoints, `PORT=abc`, `--env-file`, signals | 0 / 1 / 0 | 200/200/201/415; fail-fast; clean shutdown |
| 5 — stretch | `node scripts/verify.mjs` and `npm run verify` | 0 | **All 28 self-paced checks passed.** |

## Exercise 1 — scaffold and npm hygiene

```console
$ nvm use 24 >/dev/null && node -v && npm -v
v24.22.3
11.19.1

$ npm install --package-lock-only --no-audit --no-fund
up to date in 4s

$ node -e "console.log(require('./package-lock.json').lockfileVersion)"
3

$ rm -rf node_modules && npm ci --no-audit --no-fund
up to date in 364ms

$ npm ls --all
m03-self-paced-work@1.0.0 …/self-paced-work
└── (empty)

$ npm audit
found 0 vulnerabilities
```

All exit `0`. `npm install --no-audit --no-fund` also exited `0` (`up to date in 390ms`). The
`node --run` path was exercised with the real CLI:

```console
$ node --run log-report -- --file fixtures/sample.log --out data/run-script-report.json --top 2
12 lines (11 valid, 1 malformed) in 0.00s · 3,000 lines/s · 0.0 MB read
status  200×4  201×1  304×1  400×1  401×1  404×2  500×1
methods DELETE×1  GET×8  POST×1  PUT×1
top paths
  /tasks               4
  /health              2
latency avg 4.18ms · max 12ms
peak RSS 49.5 MB · written …/data/run-script-report.json
```

`npm run gen:log` and `npm run log-report` were also run through package scripts and exited `0`.

**Stretch (supply chain).** In a throwaway temp directory outside the project:

```console
$ npm install is-number@7.0.0 --no-audit --no-fund
added 1 package in 958ms

$ node -e "const p=require('./node_modules/is-number/package.json'); …"
name: is-number version: 7.0.0
scripts: {"test":"mocha"}

$ node -e "console.log('lockfileVersion:',require('./package-lock.json').lockfileVersion)"
lockfileVersion: 3
```

The only manifest change was `"dependencies": { "is-number": "^7.0.0" }`; there were no
`preinstall` / `install` / `postinstall` hooks. The temp directory was deleted. This exercised the
material's "vet before installing" step without adding a dependency to the learner project.

## Exercise 2 — generate the log and stream it

```console
$ node scripts/generate-log.mjs --mb 1 --out data/sample-1mb.log
generate-log: wrote …/data/sample-1mb.log
  22,668 lines · 1,048,579 bytes (1.00 MB) · seed 42 · 16ms

$ node scripts/generate-log.mjs --mb 1 --out data/sample-1mb-again.log
generate-log: wrote …/data/sample-1mb-again.log
  22,668 lines · 1,048,579 bytes (1.00 MB) · seed 42 · 15ms

$ shasum -a 256 data/sample-1mb.log data/sample-1mb-again.log
38c9d4b4c569e116c4bba558762fd75ceebdde5fd7d7e4afb0e3b566c0af861c  data/sample-1mb.log
38c9d4b4c569e116c4bba558762fd75ceebdde5fd7d7e4afb0e3b566c0af861c  data/sample-1mb-again.log

$ cmp data/sample-1mb.log data/sample-1mb-again.log
same-seed-identical=yes

$ node scripts/generate-log.mjs
generate-log: wrote …/data/access.log
  2,265,707 lines · 104,857,618 bytes (100.00 MB) · seed 42 · 954ms

$ ls -l data/access.log
-rw-r--r--  1 andilynson.torres  734501959  104857618  4 Dec 15:22 data/access.log
```

The learner generator's line counts differ from the worked build's reference numbers (2,315,293
lines / 104,857,623 bytes) because the path, method and status distributions are deliberately
different. The important property — same seed produces byte-identical output — holds.

The chunk-boundary self-check runs inside the suite:

```console
Stream — line boundaries
✓ splits a line and a multi-byte character across chunks
✓ strips CRLF and flushes the final line without a newline
```

The first check cuts `é` in half and splits a line across chunks; the result must be exactly three
lines with the character intact. The second checks CRLF stripping and a final line with no newline.

## Exercise 3 — `log-report` CLI

```console
$ node src/cli.mjs --help
Usage: node src/cli.mjs --file <path> [--out <path>] [--top <n>] [--max-line-length <n>] [--help]
…
help exit=0

$ node src/cli.mjs --file data/sample-1mb.log --out data/sample-report.json --top 5
  22,668 lines (22,668 valid, 0 malformed) in 0.02s · 1,416,750 lines/s · 1.0 MB read
  status  200×7,408  201×2,465  304×2,578  400×2,615  401×2,548  404×2,549  500×2,505
  methods DELETE×3,206  GET×12,945  POST×3,291  PUT×3,226
  latency avg 75.09ms · max 150ms
  peak RSS 60.9 MB · written …/data/sample-report.json
1mb exit=0
```

The 100 MB run (full output in Exercise 4's timing run) also exited `0` and wrote valid JSON:
2,265,707 lines, 0 malformed, status and method totals summing to 2,265,707, and top-N paths in
stable order. The error paths behaved as the material asks:

```console
$ node src/cli.mjs
error: --file is required
…
missing-flag exit=2

$ node src/cli.mjs --file fixtures/does-not-exist.log
error: cannot read fixtures/does-not-exist.log: ENOENT
missing-file exit=1
```

**Stretch — `--out -`.** The report goes to stdout, the human summary to stderr:

```console
$ node src/cli.mjs --file data/sample-1mb.log --out - --top 2 \
    > data/stdout-report.json 2> data/stdout-summary.txt
stdout-mode exit=0

$ node -e "const r=require('./data/stdout-report.json'); console.log(r.source.lines, r.paths.top.length)"
22668 2
```

The stderr summary ended with `peak RSS 59.9 MB · written <stdout>`, so pipes receive only JSON.

**Stretch — `--max-line-length`.** A 200-character path fails at a 100-character cap; the normal
fixture still passes:

```console
$ node src/cli.mjs --file fixtures/long-line.log --max-line-length 100
error: line exceeds 100 characters
long-line exit=1

$ node src/cli.mjs --file fixtures/sample.log --max-line-length 100 --out data/guard-ok.json
peak RSS 49.5 MB · written …/data/guard-ok.json
guard-ok exit=0
```

This stretch caught a real bug: the first implementation checked the cap only on the *carry* buffer,
so a complete over-long line ending in `\n` was emitted before the check. The check now runs before
each completed line is pushed (and again on flush); the failing case above was re-run after the fix.

## Exercise 4 — prove the memory behaviour

Same 104,857,618-byte file, 2,265,707 lines, seed 42.

```console
$ /usr/bin/time -l node src/cli.mjs --file data/access.log --out data/report.json --top 10
  2,265,707 lines (2,265,707 valid, 0 malformed) in 0.83s · 2,729,767 lines/s · 100.0 MB read
  peak RSS 84.9 MB · written …/data/report.json
        0.87 real         0.85 user         0.02 sys
            97353728  maximum resident set size
            53763632  peak memory footprint
exit=0

$ node --max-old-space-size=64 src/cli.mjs --file data/access.log --out data/report-64mb.json --top 5
  2,265,707 lines (2,265,707 valid, 0 malformed) in 0.82s · 2,756,335 lines/s · 100.0 MB read
  peak RSS 84.8 MB · written …/data/report-64mb.json
64mb exit=0
```

Naive control:

```console
$ /usr/bin/time -l node scripts/naive-readfile.mjs --file data/access.log
naive readFile: 2,265,707 lines (2,265,707 valid, 0 malformed), loaded in 22ms, parsed in 539ms
peak RSS at exit: 401.8 MB · heap used: 210.3 MB
        0.60 real         0.59 user         0.06 sys
           427261952  maximum resident set size
naive exit=0

$ node --max-old-space-size=64 scripts/naive-readfile.mjs --file data/access.log
FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
naive-64 exit=134
```

| Run | Heap cap | Exit | Wall clock | Memory |
| --- | --- | --- | --- | --- |
| streaming CLI, `/usr/bin/time -l` | default | **0** | 0.87 s | 97,353,728 bytes max RSS; CLI peak 84.9 MB |
| streaming CLI | `--max-old-space-size=64` | **0** | 0.82 s (CLI) | 84.8 MB peak RSS |
| naive `readFile` | default | **0** | 0.60 s | 401.8 MB RSS at exit; 427,261,952 bytes max RSS |
| naive `readFile` | `--max-old-space-size=64` | **134** | — | V8 heap-limit OOM |

The streaming run survives a cap under which the naive run dies. The naive run is still faster in
wall clock (0.60 s vs 0.83–0.87 s), exactly as the material warns: the win is bounded memory, not
throughput. The internal sampler reports slightly less than `/usr/bin/time -l` (84.9 MB vs
97.3 MB) because it samples during the run and misses process baseline and teardown; both numbers
are recorded rather than collapsed into one.

The material's stretch — why a 64 MB heap cap can sit inside a larger RSS — is answered in
`write-up.md`: RSS includes the V8 heap plus native allocations, libuv buffers, stacks and mapped
libraries, so capping the JavaScript heap does not cap the process.

## Exercise 5 — bare `node:http` server

Live requests against `PORT=3123 node src/server.mjs`:

```console
$ curl -sS -i http://127.0.0.1:3123/health
HTTP/1.1 200 OK
x-request-id: c2b62ced-b061-4241-bb62-e96b97110086
content-type: application/json; charset=utf-8
{"status":"ok","service":"m03-task-server","uptimeSeconds":1,"timestamp":"2026-12-04T07:23:45.071Z"}

$ curl -sS -i http://127.0.0.1:3123/tasks
HTTP/1.1 200 OK
{"data":[…two seeded tasks…],"count":2}

$ curl -sS -i -X POST -H 'content-type: application/json' \
    -d '{"title":"Ship M03"}' http://127.0.0.1:3123/tasks
HTTP/1.1 201 Created
{"data":{"id":"1b94ce56-…","title":"Ship M03","done":false,"createdAt":"2026-12-04T07:23:45.108Z"}}

$ curl -sS -i -X POST -H 'content-type: text/plain' \
    -d 'title=hi' http://127.0.0.1:3123/tasks
HTTP/1.1 415 Unsupported Media Type
{"error":{"code":"UNSUPPORTED_MEDIA_TYPE","message":"Content-Type must be application/json"}}
```

Lifecycle:

```console
$ kill -TERM $PID; wait $PID; echo "server exit=$?"
server exit=0
[info] listening on http://127.0.0.1:3123 (LOG_LEVEL=info)
[info] SIGTERM received — closing listener
[info] server closed

$ PORT=abc node src/server.mjs
Invalid configuration:
- PORT must be an integer between 0 and 65535, got "abc"
exit=1

$ node --env-file=data/test.env src/server.mjs &
env-file health HTTP 200
[debug] listening on http://127.0.0.1:3124 (LOG_LEVEL=debug)
[debug] SIGINT received — closing listener
[debug] server closed
env-file server exit=0
```

`PORT=3125 npm run server` also served health `200` and exited `0` on `SIGTERM`, so the package
script path works. The Express-pain reflection is in `self-paced-work/REFLECTION.md` — 11 real rows
from this implementation, including the two (graceful shutdown, fail-fast config) that Express does
not remove.

**Stretch — the smoke suite.** `scripts/verify.mjs` starts the server on port 0, exercises the CLI as
a real child process, and uses global `fetch` for HTTP:

```console
$ node scripts/verify.mjs
Stream — line boundaries
✓ splits a line and a multi-byte character across chunks
✓ strips CRLF and flushes the final line without a newline
CLI — log-report
✓ exits 0 and prints a summary
✓ counts the final newline-less line and skips the malformed one
✓ aggregates methods, statuses and status classes
✓ reports unique paths with a stable top-N order
✓ aggregates latency and the observed time range
✓ --help exits 0 and documents usage
✓ missing --file is a usage error (exit 2)
✓ unknown flag is a usage error (exit 2)
✓ bad --top is a usage error (exit 2)
✓ missing file is a runtime error (exit 1), not a crash
HTTP — bare node:http server
✓ GET /health returns 200 JSON with a generated request id
✓ GET /tasks starts with the two seeded tasks
✓ POST /tasks creates a task, trims the title and ignores extra fields
✓ GET /tasks reflects the created task
✓ a safe inbound x-request-id is echoed
✓ an unsafe inbound x-request-id is replaced
✓ unknown path is 404 with the one error shape
✓ wrong method is 405 with an Allow header
✓ invalid JSON is 400 BAD_JSON
✓ a JSON array is rejected as a body (400 BAD_JSON)
✓ an empty body is 400 BAD_JSON
✓ a non-JSON content type is 415
✓ an oversize body is 413 and the connection still answers
✓ a missing title is a 400 validation error
✓ a 121-character title is a 400 validation error
✓ a trailing slash still routes (/tasks/)

All 28 self-paced checks passed.
verify exit=0
```

`npm run verify` produced the same 28-pass result and exited `0`. The suite has 28 checks rather
than the worked build's 26 because it adds the two line-boundary checks the self-paced material
asks for.

## Material coverage

| Material item | Run? | Evidence |
| --- | --- | --- |
| Exercise 1 steps and self-checks | yes | lockfile v3, `npm ci`, empty tree, audit clean, `node --run` |
| Exercise 1 stretch | yes | temp `is-number@7.0.0` install, no lifecycle scripts, removed |
| Exercise 2 generator + determinism | yes | 1 MB twice, identical SHA-256 and `cmp`; 100 MB generated |
| Exercise 2 chunk-boundary self-check | yes | two passing stream checks |
| Exercise 2 stretch (`--max-line-length`) | yes | over-long line exit 1; normal fixture exit 0 |
| Exercise 3 CLI and exit codes | yes | help 0, usage 2, missing file 1, 1 MB and 100 MB runs 0 |
| Exercise 3 stretch (`--out -`) | yes | stdout JSON parses, summary on stderr |
| Exercise 4 memory comparison | yes | default + 64 MB, streaming vs naive, exit 134 reproduced |
| Exercise 4 stretch (heap vs RSS) | yes | answered in `write-up.md` |
| Exercise 5 endpoints and lifecycle | yes | 200/200/201/415, `SIGTERM` 0, `PORT=abc` 1, `--env-file` 0 |
| Exercise 5 reflection | yes | `self-paced-work/REFLECTION.md` |
| Exercise 5 stretch (smoke suite) | yes | `node scripts/verify.mjs`, 28 checks |
| Final deliverable (write-up) | present | `output/m03-nodejs-runtime-npm/write-up.md` |

## Additional checks

- `node --check` on every `.mjs` file → all passed.
- `git check-ignore` confirms `self-paced-work/.gitignore` excludes `data/` and `node_modules/`; the
  100 MB log is not committable.
- No runtime dependencies were added to `self-paced-work/package.json`.
- The learner solution does not import the worked build or copy its source.

## Limits and honest notes

1. **Learner numbers are not reference numbers.** The generator's distributions differ, so the
   100 MB file has 2,265,707 lines rather than 2,315,293. The memory and exit-code conclusions match
   the material; the absolute counts were never asserted against EVIDENCE.
2. **`npm ci` ran twice under different runtimes.** The first attempt used the shell default Node
   v26.13.0 and emitted `EBADENGINE`; the recorded passing run uses Node v24.22.3. This is why
   `.nvmrc` plus `nvm use 24` is part of the material.
3. **Server logs go to stdout** in the learner solution; the worked build's E7 transcript labels the
   combined capture as "server stderr". The shutdown messages and exit codes are the same.
4. **Wall-clock numbers vary run to run.** The 100 MB streaming run measured 0.82–0.84 s across
   repetitions; the table records one complete, untrimmed run rather than a best-of.
5. **No graph blast-radius check.** As recorded in the module evidence, this project has no
   `graphify-out/graph.json` or `.codegraph/codegraph.db`, so no graph query was available.

## Verdict

Every core and stretch command in `self-paced-learning.md` was executed against the learner solution.
The single defect validation found — the line-length guard missing completed lines — was fixed and
re-run. The material's claims about streaming, the 64 MB heap cap, the naive OOM, CLI exit codes,
and server lifecycle all reproduced with the learner's own numbers.

`node scripts/verify.mjs` → **All 28 self-paced checks passed.**
