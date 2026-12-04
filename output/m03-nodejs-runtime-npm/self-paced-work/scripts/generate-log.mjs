#!/usr/bin/env node
import { once } from "node:events";
import { createWriteStream } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    mb: { type: "string", default: "100" },
    out: { type: "string", default: "data/access.log" },
    seed: { type: "string", default: "42" },
  },
  allowPositionals: false,
  strict: true,
});

const mb = Number(values.mb);
if (!Number.isFinite(mb) || mb <= 0) {
  console.error("error: --mb must be a positive number");
  process.exit(2);
}

const seed = Number(values.seed);
if (!Number.isInteger(seed)) {
  console.error("error: --seed must be an integer");
  process.exit(2);
}

function mulberry32(state) {
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const paths = ["/health", "/tasks", "/tasks/search", "/users/me", "/users/1", "/users/2", "/users/3"];
const methods = ["GET", "GET", "GET", "GET", "POST", "PUT", "DELETE"];
const statuses = [200, 200, 200, 201, 304, 400, 401, 404, 500];
const random = mulberry32(seed);

const outPath = resolve(values.out);
await mkdir(dirname(outPath), { recursive: true });

const target = Math.floor(mb * 1024 * 1024);
const baseTime = Date.UTC(2026, 11, 1, 8, 0, 0);
const out = createWriteStream(outPath);

const started = process.hrtime.bigint();
let bytes = 0;
let lines = 0;
let buffer = [];

while (bytes < target) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const timestamp = new Date(baseTime + lines).toISOString();
  const latency = 1 + Math.floor(random() * 150);
  const line = `${timestamp} ${pick(methods)} ${pick(paths)} ${pick(statuses)} ${latency}\n`;
  buffer.push(line);
  bytes += Buffer.byteLength(line);
  lines += 1;

  if (buffer.length >= 1000) {
    if (!out.write(buffer.join(""))) await once(out, "drain");
    buffer = [];
  }
}
if (buffer.length > 0) {
  if (!out.write(buffer.join(""))) await once(out, "drain");
}

out.end();
await new Promise((resolveFinish, rejectFinish) => {
  out.once("finish", resolveFinish);
  out.once("error", rejectFinish);
});

const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
console.log(`generate-log: wrote ${outPath}`);
console.log(
  `  ${lines.toLocaleString("en-US")} lines · ${bytes.toLocaleString("en-US")} bytes ` +
    `(${(bytes / 1024 / 1024).toFixed(2)} MB) · seed ${seed} · ${Math.round(elapsedMs)}ms`,
);
