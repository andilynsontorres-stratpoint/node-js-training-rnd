// Exercise 1 — predict, then assert, the output order of a mixed async snippet.
// Prediction is written before any code runs. Only phase guarantees are asserted, because
// process.nextTick's position changes under top-level await (observed on Node 24 and 26).

import assert from "node:assert/strict";

// PREDICTION
//  1 sync start
//  2 microtask A (queueMicrotask)
//  3 microtask B (promise.then)
//  4 after await            — the await continuation joins the microtask queue last
//  ? top-level tick         — normally first, but top-level await defers it behind microtasks
//  5 timer                  — timers phase, next loop iteration
//  6 tick inside timer      — nextTick drains before microtasks after a callback
//  7 microtask inside timer
//  8 immediate              — check phase of this iteration
//  9 nested timer           — next timers phase, so it loses to the immediate

const order = [];
const log = (label) => {
  order.push(label);
  console.log(label);
};

console.log("PREDICTED: sync → microtask A → microtask B → after await → (tick) → timer → tick → microtask → immediate → nested timer\n");

log("1 sync start");
queueMicrotask(() => log("2 microtask A (queueMicrotask)"));
Promise.resolve().then(() => log("3 microtask B (promise.then)"));
process.nextTick(() => log("? top-level tick (process.nextTick)"));

await null;

log("4 after await");

await new Promise((resolve) => {
  let pending = 2;
  const done = () => {
    if (--pending === 0) resolve();
  };

  setTimeout(() => {
    log("5 timer (setTimeout 0)");

    process.nextTick(() => log("6 tick inside timer (process.nextTick)"));
    queueMicrotask(() => log("7 microtask inside timer (queueMicrotask)"));

    setImmediate(() => {
      log("8 immediate (setImmediate)");
      done();
    });

    setTimeout(() => {
      log("9 nested timer (setTimeout 0)");
      done();
    }, 0);
  }, 0);
});

const at = (label) => order.indexOf(label);
const prefix = [
  "1 sync start",
  "2 microtask A (queueMicrotask)",
  "3 microtask B (promise.then)",
  "4 after await",
];

assert.deepEqual(order.slice(0, 4), prefix);
assert.ok(at("? top-level tick (process.nextTick)") < at("5 timer (setTimeout 0)"));
assert.ok(at("6 tick inside timer (process.nextTick)") < at("7 microtask inside timer (queueMicrotask)"));
assert.ok(at("8 immediate (setImmediate)") < at("9 nested timer (setTimeout 0)"));

console.log("\nACTUAL ORDER:");
order.forEach((label, index) => console.log(`  ${index + 1}. ${label}`));
console.log("\nAssertion passed: phase guarantees matched the prediction.");
console.log(
  at("? top-level tick (process.nextTick)") > at("4 after await")
    ? "Observed: top-level tick ran AFTER the await continuation (top-level-await behaviour)."
    : "Observed: top-level tick ran before the await continuation (classic behaviour).",
);
console.log("Observed: inside a timer callback, tick ran before the microtask and immediate beat the nested timer.");
