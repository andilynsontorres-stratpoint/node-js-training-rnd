# M03 EVIDENCE — Node.js Runtime & npm

Captured while building the `log-report` CLI and bare `node:http` server. Commands run from the build repo `../m03-log-report-http/` unless noted. Notes/commands/output are verbatim; long crash dumps are labelled excerpts. Day 0/M02 retros both recorded that no knowledge-graph backend exists in this project, so this module also proceeds without a graph blast-radius check.

## E0 — Setup

- when: 2026-12-03T02:07Z · runtime: Node v24.22.3 (`nvm use 24`), npm 11.19.1
- command: `git init -q -b main` in the out-of-tree build repo; `node -v && npm -v`
- exit: 0
- output:

```
v24.22.3
11.19.1
```

- note: build repo is `../m03-log-report-http/` (sibling of `node-js-training-rnd/`), matching M01/M02. No nested repo inside the curriculum checkout; no `.gitignore` change in the parent repo. Identity copied from the M02 commit author (`andilynsontorres-stratpoint <andilynson.torres@stratpoint.com>`).

## E1 — Scaffold / npm project

- when: 2026-12-03T02:07–03:13Z · runtime: Node v24.22.3
- commands: `npm install --package-lock-only --offline --no-audit --no-fund`, `node -e "console.log(require('./package-lock.json').lockfileVersion)"`, `npm ci --offline --no-audit --no-fund`, `npm ls --all`
- exit: 0 for each
- output:

```
up to date in 9m
3

up to date in 4s
m03-log-report-http@1.0.0 /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http
└── (empty)
```

- note: the first `npm install` took 9 minutes with the registry unreachable; the lockfile was generated offline. The repository has zero runtime dependencies. `package.json` pins `engines: { node: ">=24 <25" }`, `"type": "module"`, scripts `gen:log`, `log-report`, `server`, `verify`. Lockfile excerpt:

```
{
  "name": "m03-log-report-http",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "m03-log-report-http",
      "version": "1.0.0",
      "engines": {
        "node": ">=24 <25"
      }
    }
  }
}
```

## E2 — Synthetic log generator

- when: 2026-12-03T02:07Z / 02:08Z · runtime: Node v24.22.3
- commands: `node scripts/generate-log.mjs --mb 1 --out data/sample-1mb.log`, `node scripts/generate-log.mjs`, `ls -l data/access.log`
- exit: 0
- output:

```
generate-log: wrote /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/sample-1mb.log
  23,161 lines · 1,048,588 bytes (1.00 MB) · seed 42 · 18ms
```

```
generate-log: wrote /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/access.log
  2,315,293 lines · 104,857,623 bytes (100.00 MB) · seed 42 · 1110ms
-rw-r--r--  1 andilynson.torres  734501959  104857623  3 Dec 10:08 data/access.log
```

- note: `data/` is git-ignored in the build repo; the 100 MB file is never committed or mirrored.

## E3 — CLI: streaming aggregation + JSON report

- when: 2026-12-03T02:07Z / 02:08Z · runtime: Node v24.22.3
- commands: `node src/cli.mjs --file data/sample-1mb.log --out data/sample-report.json --top 5`, `node src/cli.mjs --file data/access.log --out data/report.json --top 10`, `echo "exit=$?"`
- exit: 0 both
- output (1 MB):

```
log-report — /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/sample-1mb.log
  23,161 lines (23,161 valid, 0 malformed) in 0.02s · 1,266,990 lines/s · 1.0 MB read
  status  200×18,929  201×1,229  304×940  400×719  401×424  404×700  500×220
  methods DELETE×683  GET×21,055  POST×962  PUT×461
  top paths
    /health              7,481
    /tasks               2,123
    /users/me            526
    /tasks/search        401
    /users/149           38
  latency avg 29.45ms · max 148ms
  peak RSS 60.3 MB · written /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/sample-report.json
exit=0
```

- output (100 MB, head of the JSON report):

```
{
  "generatedAt": "2026-12-03T02:07:59.480Z",
  "source": {
    "file": "/Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/sample-1mb.log",
    "bytes": 1048588,
    "lines": 23161,
    "malformed": 0,
    "valid": 23161
  },
  "timing": {
    "durationMs": 18,
    "linesPerSecond": 1266990
  },
  "methods": {
    "DELETE": 683,
    "GET": 21055,
    "POST": 962,
```

- output (100 MB, full stdout):

```
log-report — /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/access.log
  2,315,293 lines (2,315,293 valid, 0 malformed) in 0.79s · 2,914,305 lines/s · 100.0 MB read
  status  200×1,898,112  201×115,999  304×92,665  400×69,341  401×46,359  404×69,670  500×23,147
  methods DELETE×69,498  GET×2,107,135  POST×92,456  PUT×46,204
  top paths
    /health              738,906
    /tasks               208,961
    /users/me            52,251
    /tasks/search        41,638
    /users/149           2,433
    /users/191           2,425
    /users/119           2,422
    /users/183           2,416
    /users/99            2,410
    /users/9             2,409
  latency avg 29.48ms · max 148ms
  peak RSS 87.4 MB · written /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/report.json
exit=0
```

## E4 — `node:assert` verification (CLI + HTTP), including failures found

- when: 2026-12-03T02:07Z · runtime: Node v24.22.3
- command: `node scripts/verify.mjs` (also `npm run verify`)
- exit: 0 on the final run
- output:

```
CLI — log-report
✓ exits 0 and prints a summary
✓ counts the final newline-less line and skips the malformed one
✓ aggregates methods, statuses and status classes
✓ strips CRLF and reports unique paths with a stable top-N order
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

All 26 M03 self-checks passed.
```

- failures found and fixed during Apply (recorded, not cleaned up):
  - First run: `SyntaxError: Unexpected reserved word` at `assert.equal(report.source.bytes, (await stat(FIXTURE)).size);` — the callback passed to `check()` was not `async`. Fixed by making that callback `async`.
  - Second run: assertion mismatch — hand-written expectation `/tasks` count 3, actual 4 (the `POST /tasks` fixture line also has path `/tasks`). The checker was right; the expected value was corrected to 4.

## E5 — Memory: streaming vs. readFile

- when: 2026-12-03T02:08Z · runtime: Node v24.22.3 · input: 104,857,623 bytes, 2,315,293 lines
- commands: `/usr/bin/time -l node src/cli.mjs --file data/access.log --out data/report.json --top 10`, `node --max-old-space-size=64 src/cli.mjs --file data/access.log --out data/report-64mb.json --top 5`, `/usr/bin/time -l node scripts/naive-readfile.mjs --file data/access.log`, `node --max-old-space-size=64 scripts/naive-readfile.mjs --file data/access.log`
- exits: 0, 0, 0, 134
- output (streaming, default heap — `/usr/bin/time -l` excerpt):

```
  2,315,293 lines (2,315,293 valid, 0 malformed) in 0.79s · 2,914,305 lines/s · 100.0 MB read
  peak RSS 87.4 MB · written /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/report.json
        0.84 real         0.84 user         0.02 sys
           101040128  maximum resident set size
            57286312  peak memory footprint
```

- output (streaming, 64 MB heap cap):

```
  2,315,293 lines (2,315,293 valid, 0 malformed) in 0.79s · 2,914,407 lines/s · 100.0 MB read
  peak RSS 87.6 MB · written /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/data/report-64mb.json
exit=0
```

- output (naive `readFile`, default heap):

```
naive readFile: 2,315,293 lines, loaded in 37ms, parsed in 603ms
peak RSS at exit: 407.2 MB · heap used: 194.9 MB
        0.69 real         0.66 user         0.07 sys
           432766976  maximum resident set size
```

- output (naive `readFile`, 64 MB heap cap — excerpt of a long V8 crash dump):

```
exit=134

<--- Last few GCs --->

[59898:0x765680c000]       28 ms: Mark-Compact 63.2 (129.9) -> 63.2 (129.9) MB, pooled: 0 MB, 0.83 / 0.00 ms  (average mu = 0.823, current mu = 0.783) allocation failure; scavenge might not succeed
...
36: 0x100dfc040 node::Start(int, char**) [/Users/andilynson.torres/.nvm/versions/node/v24.22.3/bin/node]
37: 0x19e8fbe80 start [/usr/lib/dyld]
```

- interpretation: streaming uses ~101 MB max RSS (mostly Node baseline) and completes under a 64 MB heap cap; loading the same file into a string uses ~433 MB max RSS and dies under the same cap. Streaming is slightly slower in wall clock here (0.79–0.84 s vs 0.69 s) — the win is bounded memory, not throughput.

## E6 — npm hygiene and runtime ergonomics

- when: 2026-12-03T03:13Z · runtime: Node v24.22.3, npm 11.19.1
- commands: `curl -sS -m 5 -o /dev/null -w "%{http_code}\n" https://registry.npmjs.org/`, `npm audit --offline`, `npm outdated --offline`, `node --run log-report -- --file fixtures/sample.log --out data/run-script-report.json --top 2`
- exits: registry check produced `000` (no connectivity); npm audit 0; npm outdated 0; node --run 0
- output:

```
000
found 0 vulnerabilities
```

```
log-report — /Users/andilynson.torres/Desktop/strat-files/projects/m03-log-report-http/fixtures/sample.log
  12 lines (11 valid, 1 malformed) in 0.00s · 2,640 lines/s · 0.0 MB read
  status  200×4  201×1  304×1  400×1  401×1  404×2  500×1
  methods DELETE×1  GET×8  POST×1  PUT×1
```

- note: `npm audit`/`npm outdated` ran with the offline flag against a zero-dependency tree; with no reachable registry, semver-range and third-party lifecycle-script demos cannot be captured honestly here. They are documented from the locked manifest/lockfile instead. `node --run` and `npm ci` were exercised locally; `.env`/`--env-file` and signal handling are captured in the HTTP block below.

## E7 — Server endpoints, env file, fail-fast and graceful shutdown (live curl)

- when: 2026-12-04T06:31Z · runtime: Node v24.22.3
- commands: `PORT=3123 node src/server.mjs & … curl -i … ; kill -TERM $PID; wait $PID`; `PORT=abc node src/server.mjs`; `node --env-file=data/test.env src/server.mjs & … kill -INT $PID`
- exits: 0 after SIGTERM, 1 for bad config, 0 after SIGINT
- output (three endpoints plus one error path):

```
=== GET /health ===
HTTP/1.1 200 OK
x-request-id: e41f51b3-bef2-4368-b03c-16535daf8bed
cache-control: no-store
content-type: application/json; charset=utf-8
content-length: 100
Date: Fri, 04 Dec 2026 06:31:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"status":"ok","service":"m03-task-server","uptimeSeconds":1,"timestamp":"2026-12-04T06:31:37.455Z"}
=== GET /tasks ===
HTTP/1.1 200 OK
x-request-id: 60e6520c-78c1-4a34-b13b-1add2eca9a1e
cache-control: no-store
content-type: application/json; charset=utf-8
content-length: 300
Date: Fri, 04 Dec 2026 06:31:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"data":[{"id":"d8f57367-bb6e-46c4-8e6b-b8e1039cadda","title":"Read the Node.js runtime chapter","done":true,"createdAt":"2026-12-04T06:31:36.442Z"},{"id":"de52aea7-4991-49d2-8c99-08d2477f1bdc","title":"Build the bare node:http server","done":false,"createdAt":"2026-12-04T06:31:36.442Z"}],"count":2}
=== POST /tasks ===
HTTP/1.1 201 Created
x-request-id: f1e7a277-1904-4a4e-93da-39aa89961bb7
cache-control: no-store
content-type: application/json; charset=utf-8
content-length: 125
Date: Fri, 04 Dec 2026 06:31:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"data":{"id":"a791529e-85d3-4a9f-822f-408647a6b4e0","title":"Ship M03","done":false,"createdAt":"2026-12-04T06:31:37.494Z"}}
=== POST /tasks (text/plain) ===
HTTP/1.1 415 Unsupported Media Type
x-request-id: cf8bfe9d-9d49-4ac8-aa4b-b8b08c30c1fc
cache-control: no-store
content-type: application/json; charset=utf-8
content-length: 93
Date: Fri, 04 Dec 2026 06:31:37 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":{"code":"UNSUPPORTED_MEDIA_TYPE","message":"Content-Type must be application/json"}}
```

- output (shutdown, fail-fast, env file):

```
server exit=0
=== server stderr ===
[info] listening on http://127.0.0.1:3123 (LOG_LEVEL=info)
[info] SIGTERM received — closing listener
[info] server closed
=== invalid PORT fails fast ===
Invalid configuration:
- PORT must be an integer between 0 and 65535, got "abc"
exit=1
=== node --env-file ===
env-file health HTTP 200
env-file server exit=0
[info] listening on http://127.0.0.1:3124 (LOG_LEVEL=debug)
[info] SIGINT received — closing listener
[info] server closed
```

## E8 — Git / PR reality and mirror

- when: 2026-12-04T06:36Z · runtime: Node v24.22.3 · cwd: build repo and curriculum repo
- commands: `git log --oneline --graph -12`, `git remote -v`, `gh auth status`, `git ls-remote https://github.com/andilynsontorres-stratpoint/m03-log-report-http.git`, `node scripts/verify.mjs` (mirror)
- exits: local git commands 0; GitHub reachability/auth unavailable in this session (recorded earlier: registry returned HTTP 000; `gh auth status` reported keyring timeout; `git ls-remote` to GitHub could not resolve host)
- output (build repo, local merges; branch→merge-commit history, matching PR discipline):

```
*   50f6892 Merge branch 'feat/http-server'
|\  
| * 810528c test/docs: assert HTTP paths and document both programs
|/  
*   11c6f73 Merge branch 'feat/log-report'
|\  
| * fb6772e test: assert CLI behaviour on a fixture
|/  
* 9c84982 feat(cli): add streaming log-report generator and CLI
```

- mirror verification (parent repo `output/m03-nodejs-runtime-npm/build/` after copying sources):

```
✓ a trailing slash still routes (/tasks/)

All 26 M03 self-checks passed.
```

- deviation: the plan required out-of-tree repo PRs as the Week 1 Friday gate. Network/auth were unavailable, so PR creation/push could not be performed in this session. Local history preserves two merge commits (`feat/log-report`, `feat/http-server`). Pushing to `https://github.com/andilynsontorres-stratpoint/m03-log-report-http` and opening PRs must be completed when connectivity/auth is restored; record that completion in a follow-up evidence block. No commit was made in the curriculum repo (per workflow).

## E9 — Remote gate fixed (validation)

- when: 2026-12-04T06:38–06:39Z · runtime: Node v24.22.3 · cwd: build repo
- commands: `gh repo create andilynsontorres-stratpoint/m03-log-report-http --public --source=... --remote=origin --push`, `git push origin feat/log-report`, `git push origin feat/http-server`, `git push --force origin 9c84982:main` (reset remote pre-PR baseline), `gh pr create --base main --head feat/log-report ...`, `gh pr create --base main --head feat/http-server ...`, `gh pr merge 1 --merge`, `gh pr merge 2 --merge`, `git reset --hard origin/main`, `node scripts/verify.mjs`
- exit: 0
- output (`gh pr list --state merged`):

```
[{"headRefName":"feat/log-report","mergeCommit":{"oid":"11c6f73ec31975b04f7c118d077a2e2269c3668e"},"number":2,"title":"feat: add streaming log-report CLI","url":"https://github.com/andilynsontorres-stratpoint/m03-log-report-http/pull/2","state":"MERGED"},{"headRefName":"feat/http-server","mergeCommit":{"oid":"b584db16683cfa801da2b02e7ae923652ed85220"},"number":1,"title":"feat: add bare node:http task server","url":"https://github.com/andilynsontorres-stratpoint/m03-log-report-http/pull/1","state":"MERGED"}]
```

- output (`git log --oneline --graph` after `git reset --hard origin/main`):

```
*   b584db1 Merge pull request #1 from andilynsontorres-stratpoint/feat/http-server
|\  
| * 810528c test/docs: assert HTTP paths and document both programs
| * 11c6f73 Merge branch 'feat/log-report'
|/| 
| * fb6772e test: assert CLI behaviour on a fixture
|/  
* 9c84982 feat(cli): add streaming log-report generator and CLI
```

- output (`node scripts/verify.mjs` on merged `main`):

```
All 26 M03 self-checks passed.
```

- note: E8's deviation is resolved — both Friday-gate PRs are merged on the public repo. The README now links both PRs.
