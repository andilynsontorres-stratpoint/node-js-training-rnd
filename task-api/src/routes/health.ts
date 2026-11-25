import { Router } from "express";

export const healthRouter = Router();

// No database query and no external dependency: the health check must pass
// before any credentials or services are configured.
healthRouter.get("/", (_req, res) => {
  res.status(200).json({ status: "ok", uptimeSeconds: Math.floor(process.uptime()) });
});
