import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { logger } from "./logger.ts";

const server = createApp().listen(config.PORT, () => {
  logger.info({ port: config.PORT, env: config.NODE_ENV }, "Task API listening");
});

process.on("SIGTERM", () => {
  logger.info("SIGTERM received; closing server");
  server.close((error) => {
    if (error) {
      logger.error({ err: error }, "Error during graceful shutdown");
      process.exitCode = 1;
    }
    process.exit();
  });
});
