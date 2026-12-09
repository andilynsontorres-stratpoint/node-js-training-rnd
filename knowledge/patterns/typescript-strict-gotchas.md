# TypeScript strict-mode gotchas (M04)

Real errors hit during the M04 toolkit port (recorded in `output/m04-typescript-on-node/EVIDENCE.md` E2). Both compiled only after the fix; neither was caught by reading the JS.

## 1. `Omit` + intersection does not relax a required property

```ts
// BROKEN: `status` is still required because Omit keeps it, and `& { status?: ... }`
// does not remove a required property from the intersection.
type CreateTaskInput = Omit<Task, "id" | "createdAt" | "updatedAt"> & { status?: TaskStatus };
```

**Fix:** omit the property you mean to re-declare: `Omit<Task, "id" | "status" | "createdAt" | "updatedAt"> & { status?: TaskStatus }`. Rule of thumb: if you derive-then-override a field, omit it first.

## 2. A destructured parameter loses narrowing inside closures

```ts
export function sleep(ms: number, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return Promise.reject(abortReason(signal));
  const timer = setTimeout(() => {
    signal?.removeEventListener("abort", onAbort); // TS: signal is AbortSignal | undefined
  }, ms);
}
```

`signal` is a mutable parameter binding, so TypeScript will not trust the earlier guard inside a closure that runs later. **Fix:** bind once to a `const` (`const activeSignal = signal;`) and narrow/close over the `const`, whose type cannot be reassigned.

## 3. `noUncheckedIndexedAccess` means indexed reads are `T | undefined`

A loop like `while (nextIndex < source.length) { const item = source[nextIndex]; ... }` still yields `T | undefined` under `noUncheckedIndexedAccess` because the compiler does not correlate the guard with the read. Prefer a local, commented assertion at the one provably-safe read site over weakening the flag project-wide.

## 4. Native type stripping is not a type check

`node src/main.ts` (Node 24.22.3) ran the erasable-TS file successfully but ignored `tsconfig.json` entirely (`strict`, `noUncheckedIndexedAccess`, `noEmit` had no effect). Stripping proves "erasable and runnable"; only `tsc --noEmit` proves "type-correct". Keep both in evidence, and never treat a green strip run as a substitute for the type gate.
