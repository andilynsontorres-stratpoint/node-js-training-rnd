// M02 self-paced lab — Exercises 1–4.
// Built by following self-paced-learning.md: sleep → retry → withTimeout → mapLimit.
// Each check is labelled with its exercise so VALIDATION.md can map evidence to tasks.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

export class TimeoutError extends Error {
  constructor(ms) {
    super(`Operation exceeded its ${ms}ms deadline`);
    this.name = "TimeoutError";
    this.code = "ETIMEDOUT";
  }
}

function assertDelay(ms, name = "ms") {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) {
    throw new RangeError(`${name} must be a non-negative finite number`);
  }
}

function abortReason(signal) {
  return signal.reason instanceof Error
    ? signal.reason
    : new Error("Operation aborted", { cause: signal.reason });
}

// Exercise 1 — sleep
export function sleep(ms, { signal } = {}) {
  assertDelay(ms);
  if (signal?.aborted) return Promise.reject(abortReason(signal));

  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(abortReason(signal));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

// Exercise 2 — retry
export async function retry(fn, { retries = 3, delayMs = 100, signal } = {}) {
  if (typeof fn !== "function") throw new TypeError("fn must be a function");
  if (!Number.isInteger(retries) || retries < 0) {
    throw new RangeError("retries must be a non-negative integer");
  }
  assertDelay(delayMs, "delayMs");

  let lastError;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (signal?.aborted) throw abortReason(signal);

    try {
      return await fn(attempt);
    } catch (error) {
      if (signal?.aborted) throw abortReason(signal);
      lastError = error;
      if (attempt === retries) break;
      // Simple exponential backoff; no jitter so the timing check is deterministic.
      await sleep(delayMs * 2 ** attempt, { signal });
    }
  }

  throw new Error(`retry exhausted after ${retries + 1} attempts`, { cause: lastError });
}

// Exercise 3 — withTimeout
export async function withTimeout(promise, ms, { signal } = {}) {
  assertDelay(ms);
  if (promise === null || typeof promise?.then !== "function") {
    throw new TypeError("withTimeout expects a promise");
  }
  if (signal?.aborted) throw abortReason(signal);

  const pending = Promise.resolve(promise);
  // The losing promise may reject after the race settles; absorb it.
  pending.catch(() => {});

  let timer;
  let onAbort;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
  });

  const racers = [pending, deadline];
  if (signal) {
    racers.push(
      new Promise((_, reject) => {
        onAbort = () => reject(abortReason(signal));
        signal.addEventListener("abort", onAbort, { once: true });
      }),
    );
  }

  try {
    return await Promise.race(racers);
  } finally {
    clearTimeout(timer);
    if (onAbort) signal.removeEventListener("abort", onAbort);
  }
}

// Exercise 4 — mapLimit
export async function mapLimit(items, limit, fn) {
  if (!Array.isArray(items)) throw new TypeError("items must be an array");
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("limit must be a positive integer");
  }
  if (typeof fn !== "function") throw new TypeError("fn must be a function");

  const input = [...items];
  const results = new Array(input.length);
  let cursor = 0;
  // Exercise 2/4 pitfall: a boolean flag, because `throw undefined` is legal.
  let failed = false;
  let failure;

  async function worker() {
    while (!failed) {
      const index = cursor;
      cursor += 1;
      if (index >= input.length) return;

      try {
        results[index] = await fn(input[index], index);
      } catch (error) {
        failed = true;
        failure = error;
      }
    }
  }

  const workers = Math.min(limit, input.length);
  await Promise.all(Array.from({ length: workers }, worker));

  if (failed) throw failure;
  return results;
}

export async function runSelfChecks() {
  // ---- Exercise 1: sleep -------------------------------------------------
  {
    const started = performance.now();
    await sleep(40);
    const elapsed = performance.now() - started;
    assert.ok(elapsed >= 35, `sleep(40) returned after ${elapsed.toFixed(1)}ms`);
    assert.throws(() => sleep(-5), RangeError);
    console.log("✓ E1 sleep resolves after the requested delay and rejects negative input");
  }
  {
    const controller = new AbortController();
    const pending = sleep(10_000, { signal: controller.signal });
    const started = performance.now();
    setTimeout(() => controller.abort(), 10);
    await assert.rejects(pending, (error) => error.name === "AbortError");
    assert.ok(performance.now() - started < 500, "aborted sleep kept waiting");
    console.log("✓ E1 sleep aborts promptly and clears its timer");
  }

  // ---- Exercise 2: retry -------------------------------------------------
  {
    const attempts = [];
    const value = await retry(
      (attempt) => {
        attempts.push(attempt);
        if (attempt < 2) throw new Error("transient");
        return "ok";
      },
      { retries: 3, delayMs: 5 },
    );
    assert.equal(value, "ok");
    assert.deepEqual(attempts, [0, 1, 2]);
    console.log("✓ E2 retry succeeds on the third attempt");
  }
  {
    const started = performance.now();
    let calls = 0;
    await assert.rejects(
      retry(
        () => {
          calls += 1;
          throw new Error("still broken");
        },
        { retries: 2, delayMs: 40 },
      ),
      (error) => {
        assert.equal(error.cause?.message, "still broken");
        assert.match(error.message, /3 attempts/);
        return true;
      },
    );
    const elapsed = performance.now() - started;
    assert.equal(calls, 3, `expected 3 attempts, saw ${calls}`);
    assert.ok(elapsed >= 110, `backoff totalled only ${elapsed.toFixed(1)}ms`);
    console.log("✓ E2 retry exhausts, preserves the cause, and actually waits (40ms + 80ms)");
  }
  {
    const controller = new AbortController();
    const pending = retry(
      () => {
        throw new Error("nope");
      },
      { retries: 5, delayMs: 1_000, signal: controller.signal },
    );
    setTimeout(() => controller.abort(), 20);
    await assert.rejects(pending, (error) => error.name === "AbortError");
    console.log("✓ E2 retry stops on abort during backoff");
  }

  // ---- Exercise 3: withTimeout ------------------------------------------
  {
    const value = await withTimeout(sleep(5).then(() => "done"), 1_000);
    assert.equal(value, "done");
    console.log("✓ E3 withTimeout passes through fast work");
  }
  {
    const late = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("late rejection")), 60);
    });
    await assert.rejects(withTimeout(late, 15), (error) => {
      assert.equal(error.code, "ETIMEDOUT");
      return true;
    });
    await sleep(90); // if the late rejection were unhandled, this would crash
    console.log("✓ E3 withTimeout rejects with ETIMEDOUT and absorbs the late rejection");
  }
  {
    const controller = new AbortController();
    const pending = withTimeout(new Promise(() => {}), 10_000, { signal: controller.signal });
    setTimeout(() => controller.abort(), 10);
    await assert.rejects(pending, (error) => error.name === "AbortError");
    console.log("✓ E3 withTimeout honours abort before the deadline");
  }

  // ---- Exercise 4: mapLimit ---------------------------------------------
  {
    let active = 0;
    let peak = 0;
    const results = await mapLimit([30, 5, 20, 1, 10], 3, async (ms, index) => {
      active += 1;
      peak = Math.max(peak, active);
      try {
        await sleep(ms);
        return index;
      } finally {
        active -= 1;
      }
    });
    assert.equal(peak, 3, `concurrency peaked at ${peak}, expected 3`);
    assert.deepEqual(results, [0, 1, 2, 3, 4]);
    console.log("✓ E4 mapLimit caps concurrency at 3 and keeps input order");
  }
  {
    let peak = 0;
    let active = 0;
    await mapLimit([10, 10, 10], 1, async () => {
      active += 1;
      peak = Math.max(peak, active);
      await sleep(5);
      active -= 1;
    });
    assert.equal(peak, 1);
    assert.deepEqual(await mapLimit([], 5, () => assert.fail("fn must not run")), []);
    await assert.rejects(() => mapLimit([1], 0, () => {}), RangeError);
    console.log("✓ E4 mapLimit serialises at limit 1 and handles empty input");
  }
  {
    const boom = new Error("boom");
    let started = 0;
    await assert.rejects(
      mapLimit(
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        2,
        async (index) => {
          started += 1;
          if (index === 2) throw boom;
          await sleep(5);
          return index;
        },
      ),
      (error) => error === boom,
    );
    assert.ok(started < 10, `all ${started} items ran after the first failure`);
    console.log("✓ E4 mapLimit rethrows the first failure and stops scheduling");
  }
  {
    // The trap called out in the material: `throw undefined` must still reject.
    await assert.rejects(
      mapLimit([1, 2, 3], 2, async () => {
        throw undefined;
      }),
      (reason) => reason === undefined,
    );
    console.log("✓ E4 mapLimit rejects even when a task throws undefined");
  }

  console.log("\nAll exercises 1–4 self-checks passed.");
}

const isMain =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) await runSelfChecks();
