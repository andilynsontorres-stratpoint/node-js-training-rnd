#!/usr/bin/env node
// M06 — the fixed half of the SQL-injection demo.
//
// The SQL text is a constant with one placeholder. The payload is passed to .all() as a
// value, so it is never parsed as SQL: the database receives "this string is the email",
// not "here is more query". The payload below is byte-identical to the one that dumped every
// user in vulnerable.mjs.
//
// Run: node injection/safe.mjs        (rebuild the database first)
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

// The fix is structural: the statement never changes, and the value is bound to it.
const statement = db.prepare(
  `SELECT "id", "email", "name" FROM "User" WHERE "email" = ? ORDER BY "id"`,
);

let attacks = 0;
let leaks = 0;

for (const { label, value } of payloads) {
  console.log(label);
  console.log(`  payload: ${JSON.stringify(value)}`);
  console.log(`  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = ? ORDER BY "id"`);

  const rows = statement.all(value);

  console.log(`  rows:    ${rows.length}`);
  for (const row of rows) {
    console.log(`    ${row.id}|${row.email}|${row.name}`);
  }
  console.log("");

  const isAttack = value !== "ada@example.com";
  if (isAttack) {
    attacks += 1;
    if (rows.length > 0) leaks += 1;
  }
}

console.log(
  leaks === 0
    ? `verdict: BLOCKED — all ${attacks} attack payloads were bound as data and matched nothing`
    : `verdict: STILL VULNERABLE — ${leaks}/${attacks} attack payloads returned rows`,
);

db.close();
process.exit(leaks === 0 ? 0 : 1);
