import { createServer } from "node:http";

import { loadConfig } from "./config.mjs";
import { createHandler } from "./handler.mjs";
import { createStore } from "./store.mjs";

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const server = createServer(createHandler({ store: createStore() }));
server.requestTimeout = 10_000;
server.headersTimeout = 12_000;

server.listen(config.port, "127.0.0.1", () => {
  const { port } = server.address();
  console.log(`[${config.logLevel}] listening on http://127.0.0.1:${port} (LOG_LEVEL=${config.logLevel})`);
});

function shutdown(signal) {
  console.log(`[${config.logLevel}] ${signal} received — closing listener`);
  server.close(() => {
    console.log(`[${config.logLevel}] server closed`);
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
