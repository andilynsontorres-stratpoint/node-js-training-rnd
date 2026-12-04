#!/usr/bin/env node
import { createReadStream } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { parseArgs } from "node:util";

import { LineStream } from "./lib/line-stream.mjs";
import { createAggregator } from "./lib/report.mjs";

const USAGE = `Usage: node src/cli.mjs --file <path> [--out <path>] [--top <n>] [--max-line-length <n>] [--help]

Stream a newline-delimited access log and write an aggregated JSON report.

Options:
  --file             input log file (required)
  --out              report path, or - for stdout (default: report.json)
  --top              number of paths to list (default: 10)
  --max-line-length  fail if a single line exceeds n characters (default: 1048576)
  --help             show this message`;

let values;
try {
  ({ values } = parseArgs({
    options: {
      file: { type: "string" },
      out: { type: "string", default: "report.json" },
      top: { type: "string", default: "10" },
      "max-line-length": { type: "string", default: "1048576" },
      help: { type: "boolean", default: false },
    },
    allowPositionals: false,
    strict: true,
  }));
} catch (error) {
  console.error(`error: ${error.message}\n\n${USAGE}`);
  process.exit(2);
}

if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

if (values.file === undefined) {
  console.error(`error: --file is required\n\n${USAGE}`);
  process.exit(2);
}

const top = Number(values.top);
if (!Number.isInteger(top) || top < 1) {
  console.error("error: --top must be a positive integer");
  process.exit(2);
}

const maxLineLength = Number(values["max-line-length"]);
if (!Number.isInteger(maxLineLength) || maxLineLength < 1) {
  console.error("error: --max-line-length must be a positive integer");
  process.exit(2);
}

const filePath = resolve(values.file);
let info;
try {
  info = await stat(filePath);
} catch (error) {
  console.error(`error: cannot read ${values.file}: ${error.code ?? error.message}`);
  process.exit(1);
}
if (!info.isFile()) {
  console.error(`error: cannot read ${values.file}: not a regular file`);
  process.exit(1);
}

const aggregator = createAggregator();
let peakRssBytes = 0;
const sampler = setInterval(() => {
  peakRssBytes = Math.max(peakRssBytes, process.memoryUsage().rss);
}, 25);
sampler.unref();

const started = process.hrtime.bigint();
try {
  const sink = new Writable({
    objectMode: true,
    write(line, _encoding, callback) {
      aggregator.add(line);
      callback();
    },
  });
  await pipeline(createReadStream(filePath), new LineStream({ maxLineLength }), sink);
} catch (error) {
  clearInterval(sampler);
  if (error.code === "LINE_TOO_LONG") {
    console.error(`error: ${error.message}`);
    process.exit(1);
  }
  console.error(`error: cannot read ${values.file}: ${error.code ?? error.message}`);
  process.exit(1);
}

const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
clearInterval(sampler);
peakRssBytes = Math.max(peakRssBytes, process.memoryUsage().rss);

const report = aggregator.result({
  file: filePath,
  bytes: info.size,
  top,
  durationMs: Math.round(durationMs),
  peakRssBytes,
});

const toStdout = values.out === "-";
const outPath = toStdout ? "<stdout>" : resolve(values.out);
if (toStdout) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} else {
  try {
    await mkdir(dirname(outPath), { recursive: true });
    await writeFile(outPath, `${JSON.stringify(report, null, 2)}\n`);
  } catch (error) {
    console.error(`error: cannot write ${values.out}: ${error.code ?? error.message}`);
    process.exit(1);
  }
}

const log = toStdout ? console.error : console.log;
const count = (value) => value.toLocaleString("en-US");
const statusLine = Object.entries(report.status.byCode)
  .map(([code, total]) => `${code}×${count(total)}`)
  .join("  ");
const methodLine = Object.entries(report.methods)
  .map(([method, total]) => `${method}×${count(total)}`)
  .join("  ");

log(`log-report — ${filePath}`);
log(
  `  ${count(report.source.lines)} lines (${count(report.source.valid)} valid, ${count(report.source.malformed)} malformed) ` +
    `in ${(durationMs / 1000).toFixed(2)}s · ${count(report.timing.linesPerSecond)} lines/s · ` +
    `${(info.size / 1024 / 1024).toFixed(1)} MB read`,
);
log(`  status  ${statusLine}`);
log(`  methods ${methodLine}`);
log("  top paths");
for (const { path, count: total } of report.paths.top) {
  log(`    ${path.padEnd(20)} ${count(total)}`);
}
log(`  latency avg ${report.latencyMs.average}ms · max ${report.latencyMs.max}ms`);
log(`  peak RSS ${report.memory.peakRssMb} MB · written ${outPath}`);
