// Exercise 5, part A — sequential vs parallel fetch with real numbers.
// Uses the same 5 JSONPlaceholder records both ways and refuses to pass on noise.

import assert from "node:assert/strict";

const URLS = Array.from({ length: 5 }, (_, index) => `https://jsonplaceholder.typicode.com/todos/${index + 1}`);
const ROUNDS = 3;

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`GET ${url} -> ${response.status}`);
  return response.json();
}

async function sequentially(urls) {
  const records = [];
  for (const url of urls) records.push(await getJson(url));
  return records;
}

async function inParallel(urls) {
  return Promise.all(urls.map((url) => getJson(url)));
}

async function time(run) {
  const started = performance.now();
  const records = await run(URLS);
  return { ms: performance.now() - started, records };
}

const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];
const ms = (value) => `${value.toFixed(0)} ms`;

// Warm up the connection so the first sample is not dominated by DNS/TLS setup.
await getJson(URLS[0]);

const rounds = [];
for (let round = 1; round <= ROUNDS; round += 1) {
  const sequential = await time(sequentially);
  const parallel = await time(inParallel);

  assert.deepEqual(
    sequential.records.map((record) => record.id),
    [1, 2, 3, 4, 5],
  );
  assert.deepEqual(sequential.records, parallel.records);

  rounds.push({ sequential: sequential.ms, parallel: parallel.ms });
  console.log(
    `round ${round}: sequential ${ms(sequential.ms)} | parallel ${ms(parallel.ms)} | ` +
      `${(sequential.ms / parallel.ms).toFixed(1)}× faster`,
  );
}

const sequentialMedian = median(rounds.map((round) => round.sequential));
const parallelMedian = median(rounds.map((round) => round.parallel));

console.log(`\nmedian: sequential ${ms(sequentialMedian)} | parallel ${ms(parallelMedian)}`);
console.log(`speedup: ${(sequentialMedian / parallelMedian).toFixed(1)}×`);

assert.ok(
  parallelMedian < sequentialMedian * 0.75,
  `parallel ${ms(parallelMedian)} was not at least 25% faster than sequential ${ms(sequentialMedian)}`,
);
console.log("\nAssertion passed: parallel is meaningfully faster than sequential.");

// Reflection answer (written down in VALIDATION.md): sequential pays the sum of request
// durations because each await blocks the next iteration. Parallel pays roughly the slowest
// request plus scheduling overhead, so the wall clock collapses from ~5x to ~1x.
