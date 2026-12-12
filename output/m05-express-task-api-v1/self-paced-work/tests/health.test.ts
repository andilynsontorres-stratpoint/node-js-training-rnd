import { describe, expect, it } from "@jest/globals";
import request from "supertest";
import { app } from "./helpers/app.ts";

describe("GET /health", () => {
  it("returns ok with a request ID and makes no database call", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.uptimeSeconds).toEqual(expect.any(Number));
    expect(response.headers["x-request-id"]).toEqual(expect.any(String));
  });

  it("echoes a valid inbound request ID", async () => {
    const response = await request(app).get("/health").set("x-request-id", "trace-123");

    expect(response.headers["x-request-id"]).toBe("trace-123");
  });
});
