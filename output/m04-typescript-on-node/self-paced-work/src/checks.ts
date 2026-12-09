import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { mapLimit, retry, RetryError, sleep, TimeoutError, withTimeout } from "./toolkit.ts";

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export async function runSelfChecks(): Promise<void> {
  {
    const started = performance.now();
    await sleep(30);
    const elapsed = performance.now() - started;
    assert.ok(elapsed >= 25, `sleep(30) returned after ${elapsed.toFixed(1)}ms`);
    assert.throws(() => sleep(-1), RangeError);
    console.log("✓ sleep resolves after the requested delay and rejects bad input");
  }

  {
    const controller = new AbortController();
    const started = performance.now();
    const pending = sleep(5_000, { signal: controller.signal });
    setTimeout(() => controller.abort(), 10);
    await assert.rejects(pending, isAbortError);
    const elapsed = performance.now() - started;
    assert.ok(elapsed < 1_000, `aborted sleep took ${elapsed.toFixed(1)}ms`);
    console.log("✓ sleep aborts promptly when its signal fires");
  }

  {
    const attempts: number[] = [];
    const value = await retry(
      (attempt) => {
        attempts.push(attempt);
        if (attempt < 2) throw new Error(`transient ${attempt}`);
        return "ok";
      },
      { retries: 3, delayMs: 5 },
    );
    assert.equal(value, "ok");
    assert.deepEqual(attempts, [0, 1, 2]);
    console.log("✓ retry returns the first success after two failures");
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
      (error: unknown) => {
        assert.ok(error instanceof RetryError);
        assert.equal(error.code, "ERETRY");
        assert.equal(error.attempts, 3);
        assert.ok(error.cause instanceof Error);
        assert.equal(error.cause.message, "still broken");
        return true;
      },
    );
    const elapsed = performance.now() - started;
    assert.equal(calls, 3);
    assert.ok(elapsed >= 50, `retry backoff totalled only ${elapsed.toFixed(1)}ms`);
    console.log("✓ retry exhausts, keeps the cause, and actually waited between attempts");
  }

  {
    const controller = new AbortController();
    const started = performance.now();
    const pending = retry(
      () => {
        throw new Error("nope");
      },
      { retries: 5, delayMs: 1_000, signal: controller.signal },
    );
    setTimeout(() => controller.abort(), 20);
    await assert.rejects(pending, isAbortError);
    assert.ok(performance.now() - started < 1_000);
    console.log("✓ retry stops on abort during backoff");
  }

  {
    const value = await withTimeout(
      sleep(5).then(() => "done"),
      500,
    );
    assert.equal(value, "done");
    console.log("✓ withTimeout passes through work that beats the deadline");
  }

  {
    const started = performance.now();
    const slow = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("late failure")), 100);
    });
    await assert.rejects(withTimeout(slow, 10), (error: unknown) => {
      assert.ok(error instanceof TimeoutError);
      assert.equal(error.code, "ETIMEDOUT");
      assert.equal(error.name, "TimeoutError");
      return true;
    });
    assert.ok(performance.now() - started < 100);
    await sleep(120);
    console.log("✓ withTimeout rejects a slow promise and absorbs its late rejection");
  }

  {
    const controller = new AbortController();
    const pending = withTimeout(new Promise<never>(() => {}), 5_000, { signal: controller.signal });
    setTimeout(() => controller.abort(), 10);
    await assert.rejects(pending, isAbortError);
    console.log("✓ withTimeout honours an abort signal before the deadline");
  }

  {
    let active = 0;
    let peak = 0;
    const delays = [30, 5, 20, 1, 10];
    const results = await mapLimit(delays, 3, async (ms, index) => {
      active += 1;
      peak = Math.max(peak, active);
      try {
        await sleep(ms);
        return { index, ms };
      } finally {
        active -= 1;
      }
    });
    assert.equal(peak, 3, `expected 3 concurrent tasks, saw ${peak}`);
    assert.deepEqual(results.map((result) => result.index), [0, 1, 2, 3, 4]);
    console.log("✓ mapLimit caps concurrency at 3 and preserves input order");
  }

  {
    let active = 0;
    let peak = 0;
    await mapLimit([10, 10, 10], 1, async () => {
      active += 1;
      peak = Math.max(peak, active);
      await sleep(5);
      active -= 1;
    });
    assert.equal(peak, 1);
    assert.deepEqual(await mapLimit([], 2, () => assert.fail("never called")), []);
    await assert.rejects(() => mapLimit([1], 0, () => {}), RangeError);
    console.log("✓ mapLimit serialises at limit 1 and handles empty input");
  }

  {
    const boom = new Error("boom");
    let started = 0;
    await assert.rejects(
      mapLimit(Array.from({ length: 10 }, (_, index) => index), 2, async (index) => {
        started += 1;
        if (index === 2) throw boom;
        await sleep(5);
        return index;
      }),
      (error: unknown) => error === boom,
    );
    assert.ok(started < 10, `all ${started} tasks ran after the failure`);
    console.log("✓ mapLimit rethrows the first failure without running the whole list");
  }

  {
    await assert.rejects(
      mapLimit([1, 2, 3], 2, async () => {
        throw undefined;
      }),
      (reason: unknown) => reason === undefined,
    );
    console.log("✓ mapLimit rejects even when the thrown value is undefined");
  }

  console.log("\nAll async toolkit self-checks passed.");
}

const invokedDirectly =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;
if (invokedDirectly) await runSelfChecks();
