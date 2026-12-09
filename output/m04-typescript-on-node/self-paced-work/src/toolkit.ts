export type SignalOptions = { signal?: AbortSignal };
export type RetryOptions = SignalOptions & { retries?: number; delayMs?: number };

export class TimeoutError extends Error {
  readonly code = "ETIMEDOUT";

  constructor(ms: number, options?: ErrorOptions) {
    super(`Operation timed out after ${ms}ms`, options);
    this.name = "TimeoutError";
  }
}

export class RetryError extends Error {
  readonly code = "ERETRY";
  readonly attempts: number;

  constructor(attempts: number, options?: ErrorOptions) {
    super(`Gave up after ${attempts} attempts`, options);
    this.name = "RetryError";
    this.attempts = attempts;
  }
}

function assertDuration(ms: number, name = "ms"): void {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) {
    throw new RangeError(`${name} must be a non-negative finite number`);
  }
}

function abortReason(signal: AbortSignal): Error {
  const reason: unknown = signal.reason;
  return reason instanceof Error ? reason : new Error("Operation aborted", { cause: reason });
}

export function sleep(ms: number, { signal }: SignalOptions = {}): Promise<void> {
  assertDuration(ms);
  const activeSignal = signal;
  if (activeSignal === undefined) {
    return new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    });
  }
  if (activeSignal.aborted) return Promise.reject(abortReason(activeSignal));

  return new Promise<void>((resolve, reject) => {
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(abortReason(activeSignal));
    };
    const timer = setTimeout(() => {
      activeSignal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    activeSignal.addEventListener("abort", onAbort, { once: true });
  });
}

export async function retry<T>(
  fn: (attempt: number) => T | Promise<T>,
  { retries = 3, delayMs = 100, signal }: RetryOptions = {},
): Promise<T> {
  if (typeof fn !== "function") throw new TypeError("fn must be a function");
  if (!Number.isInteger(retries) || retries < 0) {
    throw new RangeError("retries must be a non-negative integer");
  }
  assertDuration(delayMs, "delayMs");

  for (let attempt = 0; ; attempt += 1) {
    if (signal?.aborted) throw abortReason(signal);
    try {
      return await fn(attempt);
    } catch (error: unknown) {
      if (signal?.aborted) throw abortReason(signal);
      if (attempt >= retries) throw new RetryError(attempt + 1, { cause: error });
      const base = Math.min(delayMs * 2 ** attempt, 30_000);
      const jittered = Math.round(base / 2 + Math.random() * (base / 2));
      await sleep(jittered, { signal });
    }
  }
}

export async function withTimeout<T>(
  promise: PromiseLike<T>,
  ms: number,
  { signal }: SignalOptions = {},
): Promise<T> {
  assertDuration(ms);
  if (promise === null || typeof promise.then !== "function") {
    throw new TypeError("withTimeout expects a promise");
  }
  if (signal?.aborted) throw abortReason(signal);

  const pending = Promise.resolve(promise);
  pending.catch(() => {});

  let abortHandler: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(ms)), ms);
  });

  try {
    if (!signal) return await Promise.race([pending, deadline]);
    const aborted = new Promise<never>((_, reject) => {
      abortHandler = () => reject(abortReason(signal));
      signal.addEventListener("abort", abortHandler, { once: true });
    });
    return await Promise.race([pending, deadline, aborted]);
  } finally {
    clearTimeout(timer);
    if (abortHandler) signal?.removeEventListener("abort", abortHandler);
  }
}

export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => R | Promise<R>,
): Promise<R[]> {
  if (!Array.isArray(items)) throw new TypeError("items must be an array");
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("limit must be a positive integer");
  }
  if (typeof fn !== "function") throw new TypeError("fn must be a function");

  const source: readonly T[] = items;
  const results = new Array<R>(source.length);
  let nextIndex = 0;
  let failed = false;
  let failure: unknown;

  const worker = async (): Promise<void> => {
    while (!failed && nextIndex < source.length) {
      const index = nextIndex;
      nextIndex += 1;
      const item = source[index] as T;
      try {
        results[index] = await fn(item, index);
      } catch (error: unknown) {
        failed = true;
        failure = error;
      }
    }
  };

  const workers = Math.min(limit, source.length);
  await Promise.all(Array.from({ length: workers }, worker));
  if (failed) throw failure;
  return results;
}
