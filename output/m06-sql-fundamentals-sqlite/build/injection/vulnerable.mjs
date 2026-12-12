#!/usr/bin/env node
// M06 — the vulnerable half of the SQL-injection demo. DO NOT COPY THIS PATTERN.
//
// Exactly one thing is wrong here: the lookup uses a template literal, so the value the
// caller supplies is pasted into the SQL text. The database then has no way to tell the
// caller's data from the query's own syntax, and it does what the resulting text says.
//
// Run: node injection/vulnerable.mjs        (rebuild the database first)
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const dbPath = new URL("../data/task-api.db", import.meta.url);
const payloads = JSON.parse(
  readFileSync(new URL("./payloads.json", import.meta.url), "utf8"),
);

if (!existsSync(dbPath)) {
  console.error("missing data/task-api.db — run db/00-rebuild.sh first");
  process.exit(1);
}

const db = new DatabaseSync(dbPath);

// Baseline: an address that does not exist, so any payload returning rows has returned
// something the caller never asked for.
const baseline = db
  .prepare(`SELECT count(*) AS n FROM "User" WHERE "email" = 'nobody@example.com'`)
  .get().n;

let attacks = 0;
let leaks = 0;

for (const { label, value } of payloads) {
  // THE BUG — value is interpolated into the statement, not bound to it.
  const sql = `SELECT "id", "email", "name" FROM "User" WHERE "email" = '${value}' ORDER BY "id"`;

  console.log(label);
  console.log(`  payload: ${JSON.stringify(value)}`);
  console.log(`  sql:     ${sql}`);

  let rows;
  try {
    rows = db.prepare(sql).all();
  } catch (error) {
    console.log(`  error:   ${error.message}`);
    console.log("");
    continue;
  }

  console.log(`  rows:    ${rows.length}`);
  for (const row of rows) {
    console.log(`    ${row.id}|${row.email}|${row.name}`);
  }
  console.log("");

  const isAttack = value !== "ada@example.com";
  if (isAttack) {
    attacks += 1;
    if (rows.length > baseline) leaks += 1;
  }
}

console.log(
  leaks > 0
    ? `verdict: VULNERABLE — ${leaks}/${attacks} attack payloads returned rows the caller never asked for`
    : `verdict: unexpected — ${attacks} attack payloads ran and none leaked`,
);

db.close();
process.exit(leaks > 0 ? 0 : 1);
