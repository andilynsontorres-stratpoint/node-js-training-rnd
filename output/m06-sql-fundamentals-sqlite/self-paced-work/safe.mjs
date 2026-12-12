#!/usr/bin/env node
// The fixed half of the M06 injection demo.
//
// The statement is a constant with one placeholder. The payload is passed to .all() as a
// value, so it is never parsed as SQL: the database receives "this string is the email",
// not "here is more query". The payload bytes are identical to the vulnerable script's.
//
// Run: node safe.mjs        (after ./rebuild.sh)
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

// The fix is structural: the SQL text never changes; the value travels beside it.
const statement = db.prepare(
  `SELECT "id", "email", "name" FROM "User" WHERE "email" = ? ORDER BY "id"`,
);

const control = payloads.find((p) => !p.attack);
const attacks = payloads.filter((p) => p.attack);

if (!control || attacks.length < 3) {
  console.error("payloads.json needs one control value and at least three attacks");
  process.exit(1);
}

let leaked = 0;

for (const { label, value, attack } of payloads) {
  console.log(label);
  console.log(`  payload: ${JSON.stringify(value)}`);
  console.log(
    `  sql:     SELECT "id", "email", "name" FROM "User" WHERE "email" = ? ORDER BY "id"`,
  );

  const rows = statement.all(value);

  console.log(`  rows:    ${rows.length}`);
  for (const row of rows) {
    console.log(`    ${row.id}|${row.email}|${row.name}`);
  }
  console.log("");

  if (attack && rows.length > 0) {
    leaked += 1;
  }
}

const controlRows = statement.all(control.value).length;
const usersAfter = db.prepare(`SELECT count(*) AS n FROM "User"`).get().n;
db.close();

const verdict =
  controlRows === 1 && leaked === 0 && usersAfter === 6
    ? `BLOCKED — all ${attacks.length} attack payloads were bound as data and matched nothing`
    : `unexpected — control rows: ${controlRows}, leaked: ${leaked}, users: ${usersAfter}`;

console.log(`verdict: ${verdict}`);
process.exit(verdict.startsWith("BLOCKED") ? 0 : 1);
