import { randomUUID } from "node:crypto";

const MAX_BODY_BYTES = 16 * 1024;
const MAX_TITLE_LENGTH = 120;
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{1,128}$/;

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function sendError(res, status, code, message, extraHeaders = {}) {
  sendJson(res, status, { error: { code, message } }, extraHeaders);
}

function normalizePath(pathname) {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.replace(/\/+$/, "");
  return pathname;
}

function collectBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];

    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      if (!tooLarge) chunks.push(chunk);
    });
    req.on("end", () => {
      if (tooLarge) {
        const error = new Error("body exceeds limit");
        error.code = "BODY_TOO_LARGE";
        reject(error);
        return;
      }
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
}

export function createHandler({ store }) {
  async function createTask(req, res) {
    const contentType = String(req.headers["content-type"] ?? "");
    if (!contentType.toLowerCase().startsWith("application/json")) {
      req.resume();
      return sendError(res, 415, "UNSUPPORTED_MEDIA_TYPE", "Content-Type must be application/json");
    }

    let raw;
    try {
      raw = await collectBody(req, MAX_BODY_BYTES);
    } catch (error) {
      if (error.code === "BODY_TOO_LARGE") {
        return sendError(res, 413, "BODY_TOO_LARGE", "Request body exceeds 16 KiB");
      }
      return sendError(res, 400, "BAD_JSON", "Request body could not be read");
    }

    if (raw.trim() === "") return sendError(res, 400, "BAD_JSON", "Request body must be JSON");

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return sendError(res, 400, "BAD_JSON", "Request body must be valid JSON");
    }

    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return sendError(res, 400, "BAD_JSON", "Request body must be a JSON object");
    }

    const title = typeof parsed.title === "string" ? parsed.title.trim() : "";
    if (title.length === 0 || title.length > MAX_TITLE_LENGTH) {
      return sendError(
        res,
        400,
        "VALIDATION_ERROR",
        `title must be a non-empty string of at most ${MAX_TITLE_LENGTH} characters`,
      );
    }

    return sendJson(res, 201, { data: store.create({ title }) });
  }

  return async function handler(req, res) {
    const inbound = req.headers["x-request-id"];
    const requestId = typeof inbound === "string" && SAFE_REQUEST_ID.test(inbound) ? inbound : randomUUID();
    res.setHeader("x-request-id", requestId);

    try {
      const url = new URL(req.url, "http://localhost");
      const pathname = normalizePath(url.pathname);

      if (pathname === "/health") {
        if (req.method !== "GET") {
          return sendError(res, 405, "METHOD_NOT_ALLOWED", "Method not allowed", { allow: "GET" });
        }
        return sendJson(res, 200, {
          status: "ok",
          service: "m03-task-server",
          uptimeSeconds: Math.floor(process.uptime()),
          timestamp: new Date().toISOString(),
        });
      }

      if (pathname === "/tasks") {
        if (req.method === "GET") {
          const data = store.list();
          return sendJson(res, 200, { data, count: data.length });
        }
        if (req.method === "POST") return await createTask(req, res);
        return sendError(res, 405, "METHOD_NOT_ALLOWED", "Method not allowed", { allow: "GET, POST" });
      }

      return sendError(res, 404, "NOT_FOUND", "Route not found");
    } catch {
      if (!res.headersSent) return sendError(res, 500, "INTERNAL_ERROR", "Internal server error");
      return undefined;
    }
  };
}
