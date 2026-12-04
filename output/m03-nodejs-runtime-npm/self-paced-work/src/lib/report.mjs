/**
 * Pure aggregation for access-log lines: no file I/O lives here.
 *
 * Line shape: <ISO timestamp> <METHOD> <path> <status> <latencyMs>
 * Example:    2026-12-01T08:00:00.000Z GET /health 200 5
 */
const LINE_PATTERN = /^(\S+) (GET|POST|PUT|PATCH|DELETE) (\S+) (\d{3}) (\d+)$/;

export function parseLine(line) {
  const match = LINE_PATTERN.exec(line);
  if (match === null) return null;

  const [, timestamp, method, path, statusText, latencyText] = match;
  const status = Number(statusText);
  const latencyMs = Number(latencyText);
  const time = Date.parse(timestamp);

  if (!Number.isFinite(time)) return null;
  if (!Number.isInteger(status) || status < 100 || status > 599) return null;
  if (!Number.isFinite(latencyMs) || latencyMs < 0) return null;

  return { timestamp, time, method, path, status, latencyMs };
}

function toObject(map, compare = (a, b) => String(a[0]).localeCompare(String(b[0]))) {
  return Object.fromEntries([...map.entries()].sort(compare));
}

export function createAggregator() {
  const methods = new Map();
  const byCode = new Map();
  const byClass = new Map();
  const paths = new Map();

  let lines = 0;
  let valid = 0;
  let malformed = 0;
  let latencyTotal = 0;
  let latencyMax = 0;
  let from = Number.POSITIVE_INFINITY;
  let to = Number.NEGATIVE_INFINITY;

  function add(line) {
    lines += 1;
    const record = parseLine(line);
    if (record === null) {
      malformed += 1;
      return;
    }

    valid += 1;
    methods.set(record.method, (methods.get(record.method) ?? 0) + 1);
    byCode.set(record.status, (byCode.get(record.status) ?? 0) + 1);
    const klass = `${Math.floor(record.status / 100)}xx`;
    byClass.set(klass, (byClass.get(klass) ?? 0) + 1);
    paths.set(record.path, (paths.get(record.path) ?? 0) + 1);
    latencyTotal += record.latencyMs;
    if (record.latencyMs > latencyMax) latencyMax = record.latencyMs;
    if (record.time < from) from = record.time;
    if (record.time > to) to = record.time;
  }

  function result({ file, bytes, top = 10, durationMs = 0, peakRssBytes = 0 } = {}) {
    const topPaths = [...paths.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, top)
      .map(([path, count]) => ({ path, count }));

    return {
      source: { file, bytes, lines, valid, malformed },
      timing: {
        durationMs,
        linesPerSecond: durationMs > 0 ? Math.round(lines / (durationMs / 1000)) : 0,
      },
      methods: toObject(methods),
      status: {
        byCode: toObject(byCode, (a, b) => a[0] - b[0]),
        byClass: toObject(byClass),
      },
      paths: { unique: paths.size, top: topPaths },
      latencyMs: {
        total: latencyTotal,
        max: latencyMax,
        average: valid > 0 ? Number((latencyTotal / valid).toFixed(2)) : 0,
      },
      timeRange: {
        from: from === Number.POSITIVE_INFINITY ? null : new Date(from).toISOString(),
        to: to === Number.NEGATIVE_INFINITY ? null : new Date(to).toISOString(),
      },
      memory: {
        peakRssBytes,
        peakRssMb: Number((peakRssBytes / 1024 / 1024).toFixed(1)),
      },
    };
  }

  return { add, result };
}
