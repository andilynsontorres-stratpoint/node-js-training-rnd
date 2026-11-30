# Async pitfalls that produce wrong-but-quiet results

Discovered building and validating M02's async toolkit
(`output/m02-modern-javascript-async-await/m02-async-toolkit/`). Each one passes a casual review and
fails only under a specific input, so treat them as review checklist items.

## 1. A sentinel value is not a failure flag

```js
let failure;
// ...
catch (error) { failure ??= error; }
while (failure === undefined) { /* ... */ }
if (failure !== undefined) throw failure;
```

`throw undefined` and `throw null` are legal JavaScript. With the code above, such a task leaves
`failure` unset, the loop keeps scheduling, and the function resolves with holes in its results
array. Reproduced on Node 26 and Node 24:

```
mapLimit([1, 2, 3], 2, async () => { throw undefined; })  ->  [ <3 empty items> ]
```

**Rule:** track failure with an explicit boolean (`failed = true`) and keep the value separately.
Never use "value is undefined" as a proxy for "did not fail".

**Coverage:** require a self-check that throws `undefined` at any function you write with this shape
(worker pools, retry loops, collectors).

## 2. `process.nextTick` is not always before microtasks

The classic demo says nextTick drains before promise callbacks. At ESM top level with a top-level
`await`, the opposite was observed on Node 24.22.3 and 26.13.0:

```
1 sync start
2 microtask A (queueMicrotask)
3 microtask B (promise.then)
4 after await
? tick (process.nextTick)      <- after the await continuation
5 timer (setTimeout 0)
```

Inside an ordinary timer callback the classic order holds (tick → microtask → `setImmediate`).
**Rule:** assert phase guarantees (microtasks before timers, check before the next timers phase) and
print — do not assert — the tick-vs-microtask position when top-level `await` is in play.

## 3. `withTimeout(promise, ms)` does not cancel anything

Racing a promise against a timer only stops the waiting. The work keeps running, and a late
rejection becomes an unhandled rejection unless the losing promise gets a no-op `.catch(() => {})`.
Real cancellation needs an `AbortSignal` handed to the operation (`fetch(url, { signal })`).
Document both facts where callers will read them.

## 4. `assert.throws` cannot see an async rejection

An `async` function never throws synchronously; validation failures inside it become rejected
promises. Use `await assert.rejects(...)` for anything `async`, and keep synchronous validation
separate if you want `throws` coverage.

## 5. Backoff jitter and timing assertions

Jittered backoff plus "elapsed >= delay" assertions is a flaky pair unless the jitter has a known
floor. Use equal jitter (50–100% of the base delay) and assert against the floor, e.g.
`elapsed >= 0.5 * delayMs`. The same applies to network timing: warm up once, take medians across
several rounds, and make the assertion tolerant (parallel at least 25% faster) instead of exact.
