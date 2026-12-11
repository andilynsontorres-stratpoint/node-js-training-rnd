# M02 Write-Up — Modern JavaScript & Async/Await

> Reference build for the Async Toolkit lab. Repo:
> [andilynsontorres-stratpoint/m02-async-toolkit](https://github.com/andilynsontorres-stratpoint/m02-async-toolkit) ·
> module files mirrored in `output/m02-modern-javascript-async-await/build/` in the main training repo.

## What I built

- **The async toolkit** (`async-toolkit.mjs`): `sleep`, `retry(fn, { retries, delayMs })`,
  `withTimeout(promise, ms)`, and `mapLimit(items, limit, fn)`, with 12 `node:assert` self-checks.
  `node async-toolkit.mjs` prints 12 `✓` lines and exits 0. The file is one ES module with named
  exports; the checks only run when it is executed directly, so importing it has no side effects.
- **Timing comparison** (`fetch-timing.mjs`): five JSONPlaceholder `/todos/:id` requests, warmed up
  and repeated three rounds. Median: **sequential 288 ms vs parallel 64 ms — 4.5× faster** (an
  earlier run on the same machine: 322 ms vs 69 ms, 4.6×). The script asserts the parallel median is
  at least 25% faster, so a flaky or broken run fails instead of printing a disappointing number.
- **Callback → promises refactor** (`fs-refactor.mjs`): a nested `node:fs` reader (`readdir` →
  `readFile` → `stat`, manual completion counter, `err` checks at every step) refactored to
  `node:fs/promises` with `try/catch` and `Promise.all`. Assertions prove both versions return
  identical `{ name, bytes, text }` records, ignore the `.md` file, and reject with `ENOENT` /
  `EISDIR` — the refactor catches and rethrows with context, keeping the original error as `cause`.
- **Event-loop demo** (`event-loop-order.mjs`): predicted order written first, then asserted, so the
  lesson fails loudly if the runtime changes.
- **Git history:** branch `feat/async-toolkit`, nine Conventional Commits (one per utility, then the
  timing comparison, fs refactor, event-loop demo and docs), [PR #1][pr], merge commit `d774eff`.
  Merged with a merge commit so the PR is visible in history, as in M01. Validation then found a
  `mapLimit` edge case (`throw undefined`), fixed in [PR #2][pr2] (`4bcebad`, merged as `0564d22`)
  with an extra self-check — 12 checks total.

[pr]: https://github.com/andilynsontorres-stratpoint/m02-async-toolkit/pull/1
[pr2]: https://github.com/andilynsontorres-stratpoint/m02-async-toolkit/pull/2

## Why it's built this way (key decisions)

- **`retry` — a `for` loop plus exponential backoff with equal jitter.** Attempts are a plain loop,
  not `forEach`/`map`, because those cannot await: a `map(async …)` retry would fire every attempt
  at once and "succeed" without waiting. Each wait is 50–100% of `delayMs * 2 ** attempt` (capped at
  30 s), so retries do not return in a lockstep herd. The final failure is a `RetryError` with the
  underlying error as `cause` and `attempts` on the instance; aborting the signal during a backoff
  rejects immediately instead of burning the remaining retries.
- **`mapLimit` — a worker pool, not chunked batches.** `min(limit, items.length)` workers share one
  index counter and write results by index. Chunking (`for` over slices of `limit`, `Promise.all`
  per chunk) would stall a whole slot behind its slowest item and still cap concurrency correctly —
  it just wastes the limit. Chunking also makes failures wait for the whole chunk; the pool stops
  scheduling the moment one task rejects and rethrows that exact error after the in-flight tasks
  settle, so no worker dangles and no rejection is swallowed.
- **`withTimeout` — honest about what it can do.** A promise cannot be cancelled from outside, so the
  helper only stops *waiting* and rejects with `TimeoutError` (`code: "ETIMEDOUT"`). Real
  cancellation needs a `signal` handed to the work itself (`fetch(url, { signal })`); the helper
  accepts one and races it too. `clearTimeout` lives in `finally`, and the losing promise gets a
  no-op catch, so a late rejection is not reported as unhandled and the process can exit. The
  self-check deliberately waits for a late rejection to prove that.
- **Sequential then parallel, never the reverse.** Sequential is measured first each round on a warm
  connection; measuring parallel first would give it the colder connection on some rounds and muddy
  the comparison. Timings are medians of three rounds, not a single sample, because JSONPlaceholder
  latency jitters. If I had fetched only sequentially, the wall clock would be the *sum* of request
  durations; in parallel it is roughly the slowest request plus overhead — that is the whole 4.5×.
- **Async pitfall designed around: `forEach(async …)` and unhandled rejections.** The toolkit never
  starts async work inside a non-awaiting callback; `mapLimit` tracks every worker promise in a
  `Promise.all`, and `withTimeout` attaches a catch to the abandoned promise. `retry` awaits its
  backoff through `sleep` rather than `setTimeout` directly, so a failed attempt cannot race the next
  one.
- **No `package.json`.** `.mjs` gives native ESM on Node 24, and the lab forbids dependencies, so a
  manifest would only add noise. Named exports only; the self-check guard uses
  `pathToFileURL(process.argv[1])`, which works on every Node 24 minor, unlike `import.meta.main`.

## How to build it (teach it to the next trainee) — `mapLimit`

1. **Write the contract first.** `mapLimit(items, limit, fn)` returns a promise for an array the same
   length as `items`, in the same order, with at most `limit` calls to `fn` in flight. Reject on the
   first failure. Validate loudly: array, integer `limit >= 1`, function `fn`.
2. **Copy the input so the caller cannot mutate it mid-flight.** `const source = [...items]`, and
   allocate `const results = new Array(source.length)` so the output slots exist from the start.
3. **One worker, one loop.** A worker is an async function that repeatedly claims the next index
   (`const index = nextIndex++`), awaits `fn(source[index], index)`, and writes `results[index]`.
   Because the loop only claims an index when the worker is free, at most `limit` workers are ever
   inside `fn` — the cap is structural, not a counter you have to trust.
4. **Spawn `Math.min(limit, items.length)` workers and await them together** with `Promise.all`. A
   shared worker array also means a rejection cannot leave an unhandled promise behind; collect the
   first failure in a variable, let the other workers notice it and return, then rethrow it.
5. **Prove the cap and the order.** Measure concurrency inside `fn` with `active += 1` /
   `active -= 1` in a `try/finally` and record the peak; assert `peak === limit`. Use deliberately
   inverted delays (`[30, 5, 20, 1, 10]`) so a naive `map` with concurrent pushes would scramble the
   order and fail the assertion. Then check `limit = 1` (peak 1), an empty array, and a failing item
   (only the tasks already started run).

The thing that makes this easy to get subtly wrong is treating the limit as "batch size" instead of
"in-flight ceiling", and writing results with `push` instead of by index.

## Concepts worth explaining

- **Event loop:** synchronous code runs on the call stack to completion. Timers, I/O callbacks,
  `setImmediate` and close handlers live in different phases of the loop. Between callbacks, Node
  drains the `process.nextTick` queue and then the promise microtask queue. `await` suspends only the
  current async function and schedules its continuation as a microtask — it never blocks the loop, so
  other work (including other `await`s) keeps running. That is why 5 parallel fetches take about as
  long as the slowest one while 5 sequential fetches take the sum.
  - Observed in this build: **with a top-level `await`, `process.nextTick` ran *after* the `await`
    continuation and after other queued microtasks.** Inside an ordinary timer callback the classic
    rule held (tick before microtasks). `event-loop-order.mjs` asserts the phase guarantees and
    prints which case happened rather than asserting a rule that flips depending on context.
  - Observed second: inside a timer callback, `setImmediate` beat a nested `setTimeout(0)` — the
    check phase runs in the current iteration, a nested 0 ms timer waits for the next timers phase.
- **`Promise.all` vs `allSettled` / `race` / `any`:** `all` is fail-fast — one rejection rejects the
  result immediately, which is right for the timing comparison (a missing record makes the numbers
  meaningless) and for the fs refactor (a report with an unreadable file is broken). `allSettled`
  is for "I want every result and will inspect failures afterwards". `race` settles with the first
  settled promise, so it drives `withTimeout` but cannot tell success from failure; `any` waits for
  the first *success* and rejects only when everything fails — the right shape for redundant
  mirrors, not for a deadline.

## What tripped me up

- **`assert.throws` vs `assert.rejects`.** The `mapLimit` validation check initially used
  `assert.throws(() => mapLimit([1], 0, …), RangeError)` and failed: an `async` function never throws
  synchronously, it returns a rejected promise. The self-check had to switch to `assert.rejects`.
  The same distinction is the whole reason `withTimeout` needs its no-op catch.
- **Where an error is wrapped matters.** My first `EISDIR`/`ENOENT` assertion expected the per-entry
  wrapper, but `readdir` runs before the per-entry `try`, so a missing directory rejects with the raw
  `ENOENT`. Fixed by adding a fixture directory literally named `trap.txt`: `readFile` on it fails
  with `EISDIR`, which exercises the per-entry catch and proves the `cause` chain. Worth remembering:
  assertions that are "obviously right" are where behaviour-preserving refactors hide mistakes.
- **`process.nextTick` under top-level `await`.** My prediction said tick first; the run said tick
  ran after `after await`. That is a real, explainable behaviour of ESM top-level await, not a bug —
  and a good example of why the demo prints the actual order instead of just claiming one.
- **Comparing raw samples.** The first timing run showed 4.5–4.8× per round, but single samples
  wobble with CDN/keep-alive jitter. Medians of three rounds plus a warm-up request made the claim
  defensible.
- **`throw undefined` slipped through `mapLimit`.** The worker pool tracked failures with
  `failure ??= error` and looped while `failure === undefined`. Since `throw undefined` is legal
  JavaScript, a task that did it resolved with a partly empty results array instead of rejecting.
  Found during validation, fixed with a boolean `failed` flag, and pinned with a self-check. The
  lesson: sentinel values and "no value" cannot share one variable.

## Checkpoint evidence

**Self-checks (all green):**

```
✓ sleep resolves after the requested delay and rejects bad input
✓ sleep aborts promptly when its signal fires
✓ retry returns the first success after two failures
✓ retry exhausts, keeps the cause, and actually waited between attempts
✓ retry stops on abort during backoff
✓ withTimeout passes through work that beats the deadline
✓ withTimeout rejects a slow promise and absorbs its late rejection
✓ withTimeout honours an abort signal before the deadline
✓ mapLimit caps concurrency at 3 and preserves input order
✓ mapLimit serialises at limit 1 and handles empty input
✓ mapLimit rethrows the first failure without running the whole list
✓ mapLimit rejects even when the thrown value is undefined

All async toolkit self-checks passed.
```

**Timing on merged `main`, Node 24.22.3 (the pinned LTS):**

```
warm-up request: 246 ms (discarded)
round 1: sequential 296 ms | parallel 203 ms | 1.5× faster
round 2: sequential 279 ms | parallel 73 ms | 3.8× faster
round 3: sequential 281 ms | parallel 81 ms | 3.5× faster
median: sequential 281 ms | parallel 81 ms | 3.5× faster
```

The 1.5× first round is why the comparison uses medians: one slow parallel request (likely a
connection opening) dragged that round, and the assertion still passed on the median.

**Same comparison on Node 26.13.0 (this machine's default runtime):**

```
warm-up request: 192 ms (discarded)
round 1: sequential 291 ms | parallel 64 ms | 4.5× faster
round 2: sequential 283 ms | parallel 64 ms | 4.4× faster
round 3: sequential 288 ms | parallel 63 ms | 4.5× faster
median: sequential 288 ms | parallel 64 ms | 4.5× faster
```

Across runs (including an earlier pre-merge run at 322 ms vs 69 ms) parallel wins consistently
because the five requests overlap instead of queueing: the total is the slowest request plus
overhead, not the sum.

**Output-order prediction, `event-loop-order.mjs`:**

```
1 sync start
2 top-level microtask A (queueMicrotask)
3 top-level microtask B (promise.then)
4 after await
? top-level tick (process.nextTick)
5 stage timer (setTimeout 0)
6 tick inside timer (process.nextTick)
7 microtask inside timer (queueMicrotask)
8 immediate (setImmediate)
? readFile (poll phase)
9 nested timer (setTimeout 0)
```

Predicted: sync → microtask A → microtask B → after await → then timers, with the inner callback
showing tick → microtask → immediate → nested timer. The tick-at-top-level position was the one
surprise, explained above. The trailing `readFile` lands in the poll phase; its position against
`setImmediate` is a genuine race, so the demo asserts it ran but not where.

## What I'd do differently

- **Split the checks into `node:test`-style files sooner.** One module with 12 assertions is fine at
  M02 scale, but I rewrote the file four times to get one commit per utility. Next time I would
  build each utility in its own file from the start, then combine them once the history is in place —
  or accept two commits (`feat:` + `test:`) and skip the staged-file dance.
- **Add an aborted-`fetch` check to `withTimeout`.** Right now the signal path is proven with a
  never-settling promise. A real `fetch` with `AbortSignal.timeout` would show the difference between
  "stopped waiting" and "actually cancelled the request" — the exact distinction the README warns
  about.
- **Warm the connection for both paths explicitly.** Sequential benefits from the warm-up, and that
  is realistic, but a fairer experiment would pre-open one connection and reuse it, then report both
  cold and warm numbers.
- **Try Temporal for the elapsed timings.** It is awareness-only in this module, but `performance.now`
  is not wall-clock and the difference is worth being able to explain later.
