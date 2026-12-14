import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { app } from "./helpers/app.ts";
import { disconnectDatabase, resetDatabase } from "./helpers/db.ts";

describe("PATCH /api/v1/tasks/:id/complete (TDD)", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("marks a task done and sets completedAt", async () => {
    const created = await request(app)
      .post("/api/v1/tasks")
      .send({ title: "Finish M09", userId: 1 });
    expect(created.status).toBe(201);

    const response = await request(app).patch(`/api/v1/tasks/${created.body.id}/complete`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: created.body.id,
      status: "done",
    });
    expect(response.body.completedAt).toEqual(expect.any(String));
    expect(response.headers["x-request-id"]).toEqual(expect.any(String));
  });

  it("is idempotent when the task is already done", async () => {
    const created = await request(app)
      .post("/api/v1/tasks")
      .send({ title: "Already done", userId: 1 });
    const first = await request(app).patch(`/api/v1/tasks/${created.body.id}/complete`);
    const second = await request(app).patch(`/api/v1/tasks/${created.body.id}/complete`);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body.status).toBe("done");
    expect(second.body.completedAt).toBe(first.body.completedAt);
  });

  it("returns 404 for a missing task", async () => {
    const response = await request(app).patch("/api/v1/tasks/999/complete");

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      error: { code: "NOT_FOUND", message: "Task not found", requestId: expect.any(String) },
    });
    expect(response.body.error).not.toHaveProperty("stack");
  });

  it("returns 400 for an invalid id", async () => {
    const response = await request(app).patch("/api/v1/tasks/not-a-number/complete");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: "id" })]),
    );
  });
});
