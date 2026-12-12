#!/usr/bin/env node
// Check the Mermaid erDiagram in README.md against the database, mechanically.
//
// The diagram is the claim; pragma_table_info / pragma_foreign_key_list are the facts.
// Every table and column must appear on both sides, every pk > 0 column must carry PK,
// and every foreign-key column must carry FK.
//
// Run: node check-erd.mjs        (after ./rebuild.sh)
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(new URL("./data/m06.db", import.meta.url), { readOnly: true });
const readme = readFileSync(new URL("./README.md", import.meta.url), "utf8");

const block = readme.match(/```mermaid\n([\s\S]*?)```/);
if (!block) {
  console.error("no ```mermaid block found in README.md");
  process.exit(1);
}

const entities = new Map();
let current = null;

for (const raw of block[1].split("\n")) {
  const line = raw.trim();
  if (!line || line.startsWith("erDiagram")) continue;
  if (line.endsWith("{")) {
    current = line.slice(0, -1).trim();
    entities.set(current, []);
    continue;
  }
  if (line === "}") {
    current = null;
    continue;
  }
  if (current) {
    // TYPE name [PK|FK|UK][, ...]
    const [type, name, ...rest] = line.split(/\s+/);
    if (!type || !name) continue;
    const markers = rest.join(" ").split(",").map((m) => m.trim()).filter(Boolean);
    entities.get(current).push({ name, markers });
  }
}

const tables = db
  .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`)
  .all()
  .map((row) => row.name);

const problems = [];
let columnCount = 0;

for (const table of tables) {
  const columns = db.prepare(`SELECT name, pk FROM pragma_table_info(?)`).all(table);
  const fkColumns = new Set(
    db.prepare(`SELECT "from" AS col FROM pragma_foreign_key_list(?)`).all(table).map((r) => r.col),
  );

  const entity = entities.get(table);
  if (!entity) {
    problems.push(`table ${table} is missing from the ERD`);
    continue;
  }

  for (const column of columns) {
    columnCount += 1;
    const drawn = entity.find((c) => c.name === column.name);
    if (!drawn) {
      problems.push(`${table}.${column.name} is missing from the ERD`);
      continue;
    }
    if (column.pk > 0 && !drawn.markers.includes("PK")) {
      problems.push(`${table}.${column.name} is a primary key but has no PK marker`);
    }
    if (fkColumns.has(column.name) && !drawn.markers.includes("FK")) {
      problems.push(`${table}.${column.name} is a foreign key but has no FK marker`);
    }
  }

  for (const drawn of entity) {
    if (!columns.some((c) => c.name === drawn.name)) {
      problems.push(`${table}.${drawn.name} is in the ERD but not in the database`);
    }
  }
}

for (const name of entities.keys()) {
  if (!tables.includes(name)) {
    problems.push(`entity ${name} is in the ERD but not in the database`);
  }
}

db.close();

console.log(`tables=${tables.length} entities=${entities.size} columns=${columnCount}`);

if (problems.length > 0) {
  console.error(`ERD DOES NOT MATCH SCHEMA:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}

console.log("ERD MATCHES SCHEMA: every table and column, PK and FK marker agrees");
