#!/usr/bin/env node
// The vulnerable half of the M06 injection demo. DO NOT COPY THIS PATTERN.
//
// Exactly one thing is wrong: the value the caller supplies is interpolated into the SQL
// text. The database cannot tell the caller's data from the query's syntax, so it executes
// whatever the resulting string says.
//
// Run: node vulnerable.mjs        (after ./rebuild.sh)
import { existsSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const dbPath = new URL("./data/m06.db", import.meta.url);
if (!existsSync(dbPath)) {
  console.error("missing data/m06.db — run ./rebuild.sh first");
  process.exit(1);
}

const payloads = JSON.parse(
  readFileSync(new URL("./payloads.json", import.meta.url), "utf8"),
);
const db = new DatabaseSync(dbPath);

const control = payloads.find((p) => !p.attack);
const attacks = payloads.filter((p) => p.attack);

if (!control || attacks.length < 3) {
  console.error("payloads.json needs one control value and at least three attacks");
  process.exit(1);
}

let leaked = 0;
let forged = 0;

for (const { label, value, attack } of payloads) {
  // THE BUG: the value is pasted into the statement instead of being bound to it.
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

  if (attack && rows.length > 0) {
    leaked += 1;
  }
  if (rows.some((row) => row.email === "attacker@example.com")) {
    forged += 1;
  }
}

const controlOk = db
  .prepare(`SELECT count(*) AS n FROM "User" WHERE "email" = ?`)
  .get(control.value).n === 1;
const usersAfter = db.prepare(`SELECT count(*) AS n FROM "User"`).get().n;
db.close();

const verdict =
  controlOk && leaked === attacks.length && forged === 1 && usersAfter === 6
    ? `VULNERABLE — ${leaked}/${attacks.length} attack payloads returned rows the caller never asked for`
    : `unexpected — control ok: ${controlOk}, leaked: ${leaked}/${attacks.length}, forged rows: ${forged}, users: ${usersAfter}`;

console.log(`verdict: ${verdict}`);
process.exit(verdict.startsWith("VULNERABLE") ? 0 : 1);
