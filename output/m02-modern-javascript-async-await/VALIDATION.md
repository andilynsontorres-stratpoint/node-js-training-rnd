# M02 Self-Paced Learning — Validation

Worked through `self-paced-learning.md` exercise by exercise. All code lives in
`self-paced-work/` next to this file; each exercise was run until its self-checks and the material's
done criteria passed.

- **Environment:** Node v24.22.3 (pinned LTS via `.nvmrc` in `self-paced-work/`), also re-run on
  v26.13.0 (machine default) to check for version-specific behaviour.
- **Rules followed:** plain `.mjs`, no TypeScript, no test framework, no dependencies, `node:assert`
  only.
- **Date:** 2026-12-03.
- **Status: 5/5 exercises complete, all checks passing.**

## Exercise map

| Exercise | Material task | Files | Evidence |
| --- | --- | --- | --- |
| 1 — `sleep` + event loop | build `sleep`; predict/explain ordering | `async-toolkit.mjs`, `event-loop-order.mjs` | 2 checks pass; ordering asserted and explained |
| 2 — `retry` | build `retry(fn, { retries, delayMs })` | `async-toolkit.mjs` | 4 checks pass (success, exhaustion + cause, backoff timing, abort) |
| 3 — `withTimeout` | build `withTimeout(promise, ms)`; cancellation | `async-toolkit.mjs` | 3 checks pass (fast path, timeout code, abort) + late rejection absorbed |
| 4 — `mapLimit` | build `mapLimit(items, limit, fn)` | `async-toolkit.mjs` | 5 checks pass (cap, order, limit 1, first failure, `throw undefined`) |
| 5A — timing | sequential vs parallel JSONPlaceholder | `fetch-timing.mjs` | 4.4× median speedup on Node 24, asserted |
| 5B — `fs` refactor | callbacks → promises | `fs-refactor.mjs`, `fixtures/` | 3 checks pass (identical output, ENOENT, EISDIR + cause) |

## Exercise 1 — `sleep` and the event loop

Self-checks:

```
✓ E1 sleep resolves after the requested delay and rejects negative input
✓ E1 sleep aborts promptly and clears its timer
```

Event-loop prediction written before running; actual output on Node 24.22.3:

```
1 sync start
2 microtask A (queueMicrotask)
3 microtask B (promise.then)
4 after await
? top-level tick (process.nextTick)
5 timer (setTimeout 0)
6 tick inside timer (process.nextTick)
7 microtask inside timer (queueMicrotask)
8 immediate (setImmediate)
9 nested timer (setTimeout 0)

Assertion passed: phase guarantees matched the prediction.
Observed: top-level tick ran AFTER the await continuation (top-level-await behaviour).
Observed: inside a timer callback, tick ran before the microtask and immediate beat the nested timer.
```

Why: the synchronous body finishes first. `queueMicrotask` and `.then` queue promise jobs in
registration order, and the `await` continuation joins the same queue behind them. The tick queue
was expected first but drained after those microtasks here — the module keeps resuming as microtasks
with top-level `await`, so the classic "tick before promises" rule did not hold at module scope. In
the timer callback it did hold: tick → microtask, then the check phase ran `setImmediate` before the
nested `setTimeout(0)`, which must wait for the next timers phase. `sleep` is the same mechanism from
the other side: it suspends only the calling async function, so the loop keeps turning.

- [x] `sleep` resolves after the delay, rejects bad input, aborts promptly without leaving a timer.

## Exercise 2 — `retry` with backoff

```
✓ E2 retry succeeds on the third attempt
✓ E2 retry exhausts, preserves the cause, and actually waits (40ms + 80ms)
✓ E2 retry stops on abort during backoff
```

Implementation: `for (let attempt = 0; attempt <= retries; attempt++)` — no `forEach(async …)`.
Waits are `delayMs * 2 ** attempt` (40 ms then 80 ms in the exhaustion check), so the elapsed-time
assertion has a deterministic floor. Exhaustion throws with the last error as `cause`; aborting the
signal during backoff rejects immediately instead of sleeping through the remaining retries.

- [x] Returns the first success, stops after `retries + 1` attempts, preserves cause, waits between
      attempts, and honours abort.

## Exercise 3 — `withTimeout` and cancellation

```
✓ E3 withTimeout passes through fast work
✓ E3 withTimeout rejects with ETIMEDOUT and absorbs the late rejection
✓ E3 withTimeout honours abort before the deadline
```

The late-rejection check waits 90 ms after the timeout to prove the abandoned promise's rejection
does not surface as an unhandled rejection (the no-op `.catch` absorbs it), and `clearTimeout` runs
in `finally` so the process can exit.

Cancellation answer: `withTimeout(promise, ms)` **cannot cancel** the underlying work — it only stops
waiting. Real cancellation requires an `AbortSignal` passed to the operation itself, e.g.
`fetch(url, { signal: AbortSignal.timeout(500) })`. That is why the helper accepts an optional
`signal` and races it too.

- [x] Fast path resolves, slow path rejects with a stable `ETIMEDOUT`, late rejection absorbed,
      limitation explained.

## Exercise 4 — `mapLimit` and bounded concurrency

```
✓ E4 mapLimit caps concurrency at 3 and keeps input order
✓ E4 mapLimit serialises at limit 1 and handles empty input
✓ E4 mapLimit rethrows the first failure and stops scheduling
✓ E4 mapLimit rejects even when a task throws undefined
```

`min(limit, items.length)` workers share a cursor and write results by input index, so concurrency is
capped structurally and slow tasks do not reorder the output (`[30, 5, 20, 1, 10]` still returns
`[0, 1, 2, 3, 4]`). Failure is tracked with a `failed` boolean plus a separate `failure` value: using
`failure === undefined` would silently treat `throw undefined` as success and resolve with holes —
the exact trap called out in the material. The first `Error` is rethrown by identity, and after it
only already-claimed items run (3 of 10 in a measured run, never all 10).

- [x] Cap never exceeded, order preserved, `limit = 1` serial, empty input `[]`, first failure
      propagates, `throw undefined` rejects.

## Exercise 5 — Fetch timing and callback refactor

### 5A — Sequential vs parallel

Node 24.22.3, 5 requests per round, one warm-up discarded:

```
round 1: sequential 839 ms | parallel 176 ms | 4.8× faster
round 2: sequential 168 ms | parallel 38 ms | 4.4× faster
round 3: sequential 164 ms | parallel 37 ms | 4.4× faster

median: sequential 168 ms | parallel 38 ms
speedup: 4.4×

Assertion passed: parallel is meaningfully faster than sequential.
```

Node 26.13.0 re-run: median sequential 160 ms, parallel 39 ms, 4.1×.

The first round is slower on both sides (cold connection after the warm-up), which is why the
material asks for multiple rounds and a median. Sequential takes roughly the sum of five request
latencies because each `await` blocks the next iteration; parallel takes roughly the slowest request
plus scheduling overhead. The script asserts parallel is at least 25% faster, so a noise-only win
cannot pass.

### 5B — Callback `node:fs` → `fs/promises`

```
✓ E5 fs refactor returns the same records as the callback version (and skips .md)
✓ E5 both versions reject on a missing directory instead of returning undefined
✓ E5 refactored error keeps cause (…/trap.txt is a directory → EISDIR)
```

Both versions read `.txt` files only, sorted by name, returning `{ name, bytes, text }`, and the
assertion compares them deep-equal. The per-entry `try/catch` rethrows with context and `cause`, so
`fixtures/report-errors/trap.txt` (a directory named like a report) surfaces as
`Could not read "trap.txt"` with `cause.code === "EISDIR"` rather than a swallowed error.

- [x] Same records both ways, missing directory rejects with `ENOENT`, per-entry failure keeps
      `cause`, `.md` ignored.

## Final checkpoint

- [x] `node async-toolkit.mjs` — 12/12 checks pass (Node 24.22.3 and 26.13.0).
- [x] `node fetch-timing.mjs` — parallel median beats sequential by 4.1–4.4×, numbers above.
- [x] `node fs-refactor.mjs` — equality + both error paths pass.
- [x] Predicted and explained the mixed `sync / nextTick / microtask / await / setTimeout /
      setImmediate` ordering, including the top-level-await surprise.
- [x] Can name the pitfalls avoided: `forEach(async …)`, forgotten `await`, `await` in loops,
      unhandled rejection from a timed-out promise, swallowed error, and the `undefined` sentinel.

## Notes

- This is an independent learner solution, kept separate from the reference build in
  `m02-async-toolkit/`. Differences: `retry` uses uncapped, un-jittered backoff so timing assertions
  are deterministic (the reference adds equal jitter); everything else follows the same constraints.
- No files were committed. Run from `self-paced-work/` with `nvm use 24` (or plain `node` on 26).
