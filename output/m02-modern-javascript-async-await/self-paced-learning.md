# M02 Self-Paced Learning — Modern JavaScript & Async/Await

A self-paced lab for Module 2. Work through the exercises in order: each one builds the mental
model the next one depends on. The goal is not to copy a solution, but to predict behaviour, write a
small utility, and prove it with `node:assert`.

## How to use this

- **Time:** ~8–10 hours total. Split across Days 2–4 as the brief suggests.
- **Prereqs:** M01 complete (branch/PR habit, Node 24 LTS, Conventional Commits). Read
  `modules/m02-modern-javascript-async-await/brief.md` and `tasks.md` first.
- **Rules:** Plain modern JavaScript only (`.mjs`). No TypeScript, no test framework, no npm
  dependencies. Use `node:assert/strict` for self-checks.
- **Workflow:** Create your own repo/folder, pin Node 24 in `.nvmrc`, work on a feature branch, and
  commit after each exercise. Run every file with `node <file>.mjs`.
- **When stuck:** read the hint, then the Node docs, then write the smallest failing self-check you
  can. Do not skip to the reference build in `output/m02-modern-javascript-async-await/build/` until you
  have attempted the exercise yourself.

## Learning objectives

By the end you should be able to:

- Explain call stack, event loop, task queue, and microtask queue well enough to predict output order.
- Write async utilities that handle errors, cancellation, and concurrency deliberately.
- Prove behaviour with `node:assert` instead of "it looked right in the console".
- Choose between sequential and parallel async execution and measure the difference.

---

## Exercise 1 — `sleep` and the event loop

**Maps to:** tasks "Build `sleep`…" and "predict and explain output order of a setTimeout/promise/await snippet".

### Goal

Build a `sleep(ms, { signal }?)` helper and use it to make event-loop ordering concrete.

### Concepts to review

- `setTimeout`, Promise constructor, `async`/`await`
- Task queue vs microtask queue: `Promise.then` / `queueMicrotask` vs `setTimeout`
- `AbortController` / `AbortSignal`, and why timers should be cleared on abort

### Steps

1. Create `async-toolkit.mjs`. Export `sleep(ms, { signal } = {})`.
2. `sleep` should resolve after `ms` milliseconds. Validate `ms` is a non-negative finite number.
3. If `signal` is already aborted, reject immediately. If it aborts while waiting, clear the timer
   and reject with the abort reason.
4. Add a direct-execution guard so self-checks run only when the file is executed directly:
   ```js
   import { pathToFileURL } from "node:url";
   const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
   if (isMain) await runSelfChecks();
   ```
5. Write a small `event-loop-order.mjs` that logs sync code, `process.nextTick`, `queueMicrotask`,
   `Promise.resolve().then(...)`, `await null`, `setTimeout(..., 0)`, and `setImmediate(...)`.
   **Write your predicted order as a comment before running it.**

### Self-check

```js
import assert from "node:assert/strict";

const started = performance.now();
await sleep(30);
assert.ok(performance.now() - started >= 25, "sleep resolved too early");

const controller = new AbortController();
const pending = sleep(5_000, { signal: controller.signal });
setTimeout(() => controller.abort(), 10);
await assert.rejects(pending); // assert the abort shape you chose
```

### Done when

- [ ] `sleep` resolves after the delay and rejects bad input.
- [ ] Aborting a sleep rejects promptly and does not leave a long timer alive.
- [ ] You can explain why your event-loop script printed in that order.

### Stretch

Add `sleep` support to a fake "poll until ready" loop, but make sure the loop checks an
`AbortSignal` so it cannot run forever.

---

## Exercise 2 — `retry` with backoff

**Maps to:** tasks "Build `retry(fn, { retries, delayMs })`…" and async pitfalls (forgotten `await`, `forEach(async …)`).

### Goal

Retry a failing async operation a bounded number of times, with a delay between attempts, without
hiding the original error.

### Concepts to review

- `try/catch/finally` in async functions
- Error `cause` and custom error classes
- Exponential backoff and jitter (why identical retry storms are bad)
- Why `forEach(async ...)` cannot drive retries

### Steps

1. Export `retry(fn, { retries = 3, delayMs = 100, signal } = {})`.
2. Call `fn(attempt)`. If it resolves, return the value. If it rejects, retry up to `retries` more
   times.
3. Wait between retries. Start simple (`delayMs`), then improve to exponential backoff
   (`delayMs * 2 ** attempt`) and optionally add jitter.
4. If all attempts fail, throw a clear error. Keep the last underlying error as `cause`.
5. If `signal` aborts, stop immediately — including during backoff.

### Self-check

```js
let attempts = [];
const value = await retry((attempt) => {
  attempts.push(attempt);
  if (attempt < 2) throw new Error("transient");
  return "ok";
}, { retries: 3, delayMs: 5 });

assert.equal(value, "ok");
assert.deepEqual(attempts, [0, 1, 2]);

await assert.rejects(
  retry(() => { throw new Error("still broken"); }, { retries: 2, delayMs: 5 }),
  (error) => error.cause?.message === "still broken",
);
```

### Done when

- [ ] `retry` returns the first successful value.
- [ ] It stops after the configured number of attempts and preserves the cause.
- [ ] It actually waits between attempts (assert a lower-bound elapsed time).
- [ ] It does not use `forEach(async ...)` or start attempts concurrently.

### Stretch

Make retry configurable with `shouldRetry(error, attempt)`. Default to retrying any error; then
write a check that does *not* retry a `TypeError`.

---

## Exercise 3 — `withTimeout` and cancellation

**Maps to:** tasks "Build `withTimeout(promise, ms)`…" and `AbortController` / `AbortSignal.timeout`.

### Goal

Wrap a promise with a deadline, and learn the difference between "stop waiting" and "cancel the work".

### Concepts to review

- `Promise.race`
- `clearTimeout` in `finally`
- Unhandled rejections: what happens to the losing promise?
- `AbortSignal.timeout` and passing a signal to real APIs like `fetch`

### Steps

1. Export `withTimeout(promise, ms, { signal } = {})`.
2. Race `promise` against a timer that rejects with a `TimeoutError` (give it a stable `code`, e.g.
   `ETIMEDOUT`).
3. In `finally`, clear the timer. If you attached an abort listener, remove it.
4. Handle the late-settling promise: attach a no-op catch so a rejection after timeout does not
   become an unhandled rejection.
5. Write a short comment or README note answering: **can `withTimeout` cancel an arbitrary promise?
   If not, what does real cancellation look like?**

### Self-check

```js
const fast = await withTimeout(Promise.resolve("done"), 100);
assert.equal(fast, "done");

await assert.rejects(
  withTimeout(new Promise(() => {}), 20),
  (error) => error.code === "ETIMEDOUT",
);

// Prove a late rejection does not crash the process as unhandled.
const late = new Promise((_, reject) => setTimeout(() => reject(new Error("late")), 50));
await assert.rejects(withTimeout(late, 10));
await sleep(80);
```

### Done when

- [ ] Fast promises resolve through `withTimeout`.
- [ ] Slow promises reject with a stable timeout error.
- [ ] A late rejection from the original promise is absorbed.
- [ ] You can explain the cancellation limitation out loud.

### Stretch

Accept an `AbortSignal` and reject when either the deadline or the signal wins. Then try
`fetch(url, { signal: AbortSignal.timeout(500) })` and compare it with `withTimeout(fetch(url), 500)`.

---

## Exercise 4 — `mapLimit` and bounded concurrency

**Maps to:** tasks "Build `mapLimit(items, limit, fn)`…" and pitfalls "await inside loops", ordering, swallowed errors.

### Goal

Process an array with at most `limit` async operations in flight, preserving input order.

### Concepts to review

- Concurrency vs parallelism (on one JS thread)
- Worker-pool pattern vs chunked batches
- Why result order must follow input order, not completion order
- Failure handling: stop scheduling new work, do not swallow rejections

### Steps

1. Export `mapLimit(items, limit, fn)`.
2. Validate inputs: `items` is an array, `limit` is a positive integer, `fn` is a function.
3. Keep a shared `nextIndex` counter. Spawn `Math.min(limit, items.length)` workers; each worker
   loops, claims the next index, awaits `fn(item, index)`, and writes to `results[index]`.
4. If a task fails, record the failure, stop scheduling new work, let in-flight workers finish their
   current step, then rethrow the original error.
5. **Trap to avoid:** use a boolean failure flag, not `failure === undefined`. `throw undefined` is
   legal JavaScript.

### Self-check

```js
let active = 0;
let peak = 0;
const result = await mapLimit([30, 5, 20, 1, 10], 3, async (ms, index) => {
  active += 1;
  peak = Math.max(peak, active);
  try {
    await sleep(ms);
    return index;
  } finally {
    active -= 1;
  }
});

assert.equal(peak, 3);
assert.deepEqual(result, [0, 1, 2, 3, 4]); // input order, not completion order

await assert.rejects(
  mapLimit([1, 2, 3], 2, async () => { throw undefined; }),
  (reason) => reason === undefined,
);
```

### Done when

- [ ] Concurrency never exceeds `limit`.
- [ ] Results keep input order even when tasks finish out of order.
- [ ] `limit = 1` behaves sequentially; empty input returns `[]`.
- [ ] The first failure propagates; non-`Error` throws (including `undefined`) still reject.

### Stretch

Return `{ results, errors }` in an `allSettled` variant, or add an `AbortSignal` that stops
scheduling new work.

---

## Exercise 5 — Fetch timing and callback refactor

**Maps to:** tasks "Fetch from JSONPlaceholder sequentially, then in parallel..." and "Refactor a piece of callback-style `node:fs` code to promises/async-await".

### Goal

Apply the utilities and concepts to two real Node patterns: network I/O and filesystem callbacks.

### Concepts to review

- `fetch`, response `.json()`, `response.ok`
- `Promise.all` vs `allSettled` / `race` / `any`
- `node:fs` callbacks vs `node:fs/promises`
- `Error` `cause`, and why swallowed errors are dangerous

### Steps

#### Part A — Sequential vs parallel fetch

1. Create `fetch-timing.mjs`. Pick 5 JSONPlaceholder URLs, for example
   `https://jsonplaceholder.typicode.com/todos/1` through `/5`.
2. Do one warm-up request and discard it (cold connections skew the first sample).
3. Run the same requests **sequentially** (`for...of` + `await`) and **in parallel** (`Promise.all`).
4. Measure with `performance.now()`. Repeat 2–3 rounds and report median or per-round numbers.
5. Assert the comparison is meaningful, e.g. parallel median is at least 25% faster. Print the
   actual numbers — the brief requires them.

#### Part B — Callback `fs` refactor

1. Create `fixtures/report/` with two `.txt` files and one `.md` file.
2. Write `fs-refactor.mjs` with two implementations that read `.txt` files, sort by name, and return
   `{ name, bytes, text }`.
3. "Before": use `node:fs` callbacks (`readdir`, `readFile`, `stat`) with explicit `err` checks and a
   manual completion counter.
4. "After": use `node:fs/promises` with `await`, `Promise.all`, and `try/catch`. Rethrow with
   context and `cause` — do not swallow errors.
5. Assert the outputs are identical. Assert a missing directory rejects with `ENOENT`. Add one case
   where a read fails per-entry (hint: a directory named `trap.txt`) so you can prove `cause`.

### Self-check

```js
assert.deepEqual(await readReportCallbackAsync(dir), await readReportAsync(dir));
await assert.rejects(readReportAsync(join(dir, "missing")), { code: "ENOENT" });
```

### Done when

- [ ] Sequential and parallel fetch both return the same records.
- [ ] Printed timings show parallel beating sequential, and you can explain why.
- [ ] The async fs version produces byte-identical output to the callback version.
- [ ] Missing/bad paths reject with useful errors; no swallowed errors, no `undefined` returns.

### Stretch

Use `AbortSignal.timeout(10_000)` on fetches. Try `Promise.allSettled` and explain when you would
prefer it over `Promise.all`.

---

## Final checkpoint

Before moving to M03, confirm every item:

- [ ] `node async-toolkit.mjs` passes all self-checks.
- [ ] `node fetch-timing.mjs` prints real numbers and parallel wins.
- [ ] `node fs-refactor.mjs` passes before/after equality and error-path checks.
- [ ] You can predict and explain a mixed `sync / nextTick / microtask / await / setTimeout / setImmediate` ordering.
- [ ] You can name at least three pitfalls you avoided: forgotten `await`, `await` in loops,
      `forEach(async ...)`, unhandled rejection, swallowed error, or `Promise.race` cancellation leak.
- [ ] Your write-up has actual evidence: self-check output, timing numbers, and the ordering explanation.

## Submission / reflection

When you finish, write a short reflection:

1. Which utility was hardest to get right, and what bug did your self-check catch?
2. Where did `await` change behaviour in a way you didn't expect?
3. What would you change before porting this toolkit to TypeScript in M04?