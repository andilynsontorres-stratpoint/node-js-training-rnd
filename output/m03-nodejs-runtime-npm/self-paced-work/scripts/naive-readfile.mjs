#!/usr/bin/env node
/**
 * Deliberately naive control: read the whole file into a string, then parse it.
 * The point is to compare memory against the streaming CLI.
 */
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";

import { parseLine } from "../src/lib/report.mjs";

const { values } = parseArgs({
  options: { file: { type: "string" } },
  allowPositionals: false,
  strict: true,
});

if (values.file === undefined) {
  console.error("error: --file is required");
  process.exit(2);
}

const loadStarted = process.hrtime.bigint();
let text;
try {
  text = await readFile(values.file, "utf8");
} catch (error) {
  console.error(`error: cannot read ${values.file}: ${error.code ?? error.message}`);
  process.exit(1);
}
const loadMs = Number(process.hrtime.bigint() - loadStarted) / 1e6;

const parseStarted = process.hrtime.bigint();
const parts = text.split("\n");
if (parts.length > 0 && parts[parts.length - 1] === "") parts.pop();

let valid = 0;
let malformed = 0;
for (const part of parts) {
  const line = part.endsWith("\r") ? part.slice(0, -1) : part;
  if (parseLine(line) === null) malformed += 1;
  else valid += 1;
}
const parseMs = Number(process.hrtime.bigint() - parseStarted) / 1e6;

const memory = process.memoryUsage();
console.log(
  `naive readFile: ${parts.length.toLocaleString("en-US")} lines ` +
    `(${valid.toLocaleString("en-US")} valid, ${malformed.toLocaleString("en-US")} malformed), ` +
    `loaded in ${loadMs.toFixed(0)}ms, parsed in ${parseMs.toFixed(0)}ms`,
);
console.log(
  `peak RSS at exit: ${(memory.rss / 1024 / 1024).toFixed(1)} MB · ` +
    `heap used: ${(memory.heapUsed / 1024 / 1024).toFixed(1)} MB`,
);
