// Exercise 5, part B — callback-style node:fs refactored to promises.
// The callback version is the "before"; the promise version is the "after".
// Assertions prove identical output and that both error paths reject instead of returning junk.

import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs";
import { readdir as readdirPromise, readFile as readFilePromise, stat as statPromise } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const REPORT_DIR = fileURLToPath(new URL("./fixtures/report/", import.meta.url));
const TRAP_DIR = fileURLToPath(new URL("./fixtures/report-errors/", import.meta.url));

// --- Before: callbacks, manual error checks, manual completion counter ---------
function readReportWithCallbacks(dir, callback) {
  readdir(dir, (listError, entries) => {
    if (listError) return callback(listError);

    const names = entries.filter((name) => name.endsWith(".txt")).toSorted();
    const records = [];
    let remaining = names.length;
    let settled = false;

    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      callback(error, value);
    };

    if (remaining === 0) return finish(null, records);

    for (const name of names) {
      const path = join(dir, name);
      readFile(path, "utf8", (readError, text) => {
        if (settled) return;
        if (readError) return finish(readError);
        stat(path, (statError, stats) => {
          if (settled) return;
          if (statError) return finish(statError);
          records.push({ name, bytes: stats.size, text });
          remaining -= 1;
          if (remaining === 0) finish(null, records);
        });
      });
    }
  });
}

const readReportWithCallbacksAsync = (dir) =>
  new Promise((resolve, reject) => {
    readReportWithCallbacks(dir, (error, value) => (error ? reject(error) : resolve(value)));
  });

// --- After: fs/promises, await, one try/catch, context via cause --------------
async function readReportWithPromises(dir) {
  const entries = await readdirPromise(dir);
  const names = entries.filter((name) => name.endsWith(".txt")).toSorted();

  return Promise.all(
    names.map(async (name) => {
      const path = join(dir, name);
      try {
        const [text, stats] = await Promise.all([readFilePromise(path, "utf8"), statPromise(path)]);
        return { name, bytes: stats.size, text };
      } catch (error) {
        throw new Error(`Could not read "${name}"`, { cause: error });
      }
    }),
  );
}

const byName = (a, b) => a.name.localeCompare(b.name);

async function runSelfChecks() {
  // Exercise 5B.1 — the refactor is behaviour preserving.
  const before = await readReportWithCallbacksAsync(REPORT_DIR);
  const after = await readReportWithPromises(REPORT_DIR);
  assert.deepEqual(after.toSorted(byName), before.toSorted(byName));
  assert.deepEqual(after.map((record) => record.name), ["alpha.txt", "beta.txt"]);
  assert.ok(after.every((record) => record.text.length > 0));
  console.log("✓ E5 fs refactor returns the same records as the callback version (and skips .md)");

  // Exercise 5B.2 — missing directory rejects in both versions.
  await assert.rejects(readReportWithCallbacksAsync(join(REPORT_DIR, "missing")), (error) => {
    assert.equal(error.code, "ENOENT");
    return true;
  });
  await assert.rejects(readReportWithPromises(join(REPORT_DIR, "missing")), (error) => {
    assert.equal(error.code, "ENOENT");
    return true;
  });
  console.log("✓ E5 both versions reject on a missing directory instead of returning undefined");

  // Exercise 5B.3 — a per-entry failure keeps the original error as cause.
  await assert.rejects(readReportWithPromises(TRAP_DIR), (error) => {
    assert.match(error.message, /Could not read "trap\.txt"/);
    assert.equal(error.cause?.code, "EISDIR");
    return true;
  });
  console.log("✓ E5 refactored error keeps cause (…/trap.txt is a directory → EISDIR)");

  console.log("\nExercise 5B self-checks passed.");
}

await runSelfChecks();
