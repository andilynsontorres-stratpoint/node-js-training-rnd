// Express 5 exposes req.query through a read-only getter, so the validate
// middleware stores every parsed source here. Handlers read it through
// validated() in src/middleware/validate.ts, never through req.body directly.
import "express";

declare global {
  namespace Express {
    interface Request {
      valid: Partial<Record<"body" | "params" | "query", unknown>>;
    }
  }
}
