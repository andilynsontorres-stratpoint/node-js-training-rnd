import { describe, expect, it } from "@jest/globals";
import express from "express";
import request from "supertest";
import { z } from "zod";
import { BadRequestError } from "../src/errors.ts";
import { mockApiKey } from "../src/middleware/api-key.ts";
import { errorHandler, notFoundHandler } from "../src/middleware/error-handler.ts";
import { requestId } from "../src/middleware/request-id.ts";
import { validate } from "../src/middleware/validate.ts";

function makeTestApp() {
  const app = express();
  app.use(requestId);
  app.use(express.json());
  app.post("/throws", () => {
    throw new BadRequestError("Bad input", "BAD_REQUEST", [{ path: "field", message: "Required" }]);
  });
  app.post(
    "/validated",
    validate({ body: z.object({ title: z.string().min(1) }) }),
    (_req, res) => {
      res.status(200).json({ ok: true });
    },
  );
  app.get("/protected", mockApiKey, (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

const app = makeTestApp();

describe("central error handler", () => {
  it("uses the one error envelope, including details and request ID", async () => {
    const response = await request(app).post("/throws");

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: "BAD_REQUEST",
      message: "Bad input",
      details: [{ path: "field", message: "Required" }],
    });
    expect(response.body.error.requestId).toEqual(expect.any(String));
    expect(JSON.stringify(response.body)).not.toContain("stack");
  });

  it("maps Zod failures to 400 VALIDATION_ERROR with field details", async () => {
    const response = await request(app).post("/validated").send({ title: "" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toBeDefined();
  });

  it("returns 404 with the same envelope for unknown routes", async () => {
    const response = await request(app).get("/missing");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(response.body.error.requestId).toEqual(expect.any(String));
  });
});

describe("mock API-key auth", () => {
  it("rejects a missing key with 401 and the standard envelope", async () => {
    const response = await request(app).get("/protected");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
  });

  it("accepts the local mock key without calling any provider", async () => {
    const response = await request(app).get("/protected").set("x-api-key", "dev-mock-key");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ ok: true });
  });
});

describe("error handler safety", () => {
  it("never leaks stack traces or internal messages on unexpected errors", async () => {
    const boomApp = express();
    boomApp.use(requestId);
    boomApp.get("/boom", () => {
      throw new Error("kaboom secret");
    });
    boomApp.use(notFoundHandler);
    boomApp.use(errorHandler);

    const response = await request(boomApp).get("/boom").set("x-request-id", "trace-500");

    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
        requestId: "trace-500",
      },
    });
    expect(JSON.stringify(response.body)).not.toMatch(/stack|kaboom|\\bat\\s+/);
    expect(response.body.error).not.toHaveProperty("details");
  });
});
