import { beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { app } from "./helpers/app.ts";
import { prisma } from "../src/db.ts";

async function resetDb(): Promise<void> {
  await prisma.task.deleteMany();
  await prisma.user.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, email: "validation.user@example.test", name: "Validation User" },
  });
}

describe("Zod request contract", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("rejects unknown body keys instead of silently dropping them", async () => {
    const response = await request(app)
      .post("/api/v1/tasks")
      .send({ title: "Strict body", userId: 1, extra: true });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "(root)", message: expect.stringContaining("extra") }),
      ]),
    );
  });

  it("rejects unknown fields on PATCH even when a valid field is present", async () => {
    const created = await request(app).post("/api/v1/tasks").send({ title: "Patch me", userId: 1 });

    const response = await request(app)
      .patch(`/api/v1/tasks/${created.body.id}`)
      .send({ status: "done", internalNote: "nope" });

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: "(root)",
          message: expect.stringContaining("internalNote"),
        }),
      ]),
    );
  });

  it("coerces query-string numbers and applies list defaults", async () => {
    const response = await request(app).get("/api/v1/tasks?page=2&pageSize=5");

    expect(response.status).toBe(200);
    expect(response.body.meta).toMatchObject({ page: 2, pageSize: 5 });
  });

  it("rejects an out-of-range pageSize with the field path", async () => {
    const response = await request(app).get("/api/v1/tasks?pageSize=101");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: "pageSize" })]),
    );
  });

  it("rejects an empty q instead of searching for an empty string", async () => {
    const response = await request(app).get("/api/v1/tasks?q=");

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: "q" })]),
    );
  });

  it("validates params and body together and reports every field", async () => {
    const response = await request(app).patch("/api/v1/tasks/not-a-number").send({});

    expect(response.status).toBe(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "id" }),
        expect.objectContaining({ path: "(root)", message: "At least one field must be provided" }),
      ]),
    );
  });

  it("always returns details as { path, message } only", async () => {
    const response = await request(app)
      .post("/api/v1/tasks")
      .send({ title: "", status: "nope", userId: 0, priority: 99 });

    expect(response.status).toBe(400);
    for (const detail of response.body.error.details) {
      expect(Object.keys(detail).sort()).toEqual(["message", "path"]);
      expect(typeof detail.path).toBe("string");
      expect(typeof detail.message).toBe("string");
    }
  });
});
