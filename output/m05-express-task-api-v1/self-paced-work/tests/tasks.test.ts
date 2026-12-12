import { beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { app } from "./helpers/app.ts";
import { resetTasksStore } from "../src/store/tasks.store.ts";

describe("/api/v1/tasks", () => {
  beforeEach(() => {
    resetTasksStore();
  });

  it("GET /api/v1/tasks returns an empty list initially", async () => {
    const response = await request(app).get("/api/v1/tasks");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [] });
    expect(response.headers["x-request-id"]).toEqual(expect.any(String));
  });

  it("POST /api/v1/tasks creates a task with defaults", async () => {
    const response = await request(app)
      .post("/api/v1/tasks")
      .send({ title: "  Write M05  ", description: "Ship Task API v1" });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      title: "Write M05",
      description: "Ship Task API v1",
      status: "todo",
    });
    expect(response.body.id).toEqual(expect.any(String));
  });

  it("POST /api/v1/tasks returns 400 VALIDATION_ERROR with details for invalid input", async () => {
    const response = await request(app)
      .post("/api/v1/tasks")
      .send({ title: "", status: "nope", extra: true });

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: "VALIDATION_ERROR",
      message: "Request validation failed",
    });
    expect(response.body.error.requestId).toEqual(expect.any(String));
    expect(Array.isArray(response.body.error.details)).toBe(true);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "title" }),
        expect.objectContaining({ path: "status" }),
        expect.objectContaining({ path: "extra" }),
      ]),
    );
  });

  it("GET /api/v1/tasks/:id returns a task", async () => {
    const created = await request(app).post("/api/v1/tasks").send({ title: "Read brief" });

    const response = await request(app).get(`/api/v1/tasks/${created.body.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: created.body.id,
      title: "Read brief",
      status: "todo",
    });
  });

  it("GET /api/v1/tasks/:id returns 404 for a missing task", async () => {
    const response = await request(app).get("/api/v1/tasks/11111111-1111-4111-8111-111111111111");

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({
      code: "NOT_FOUND",
      message: "Task not found",
    });
    expect(response.body.error.requestId).toEqual(expect.any(String));
    expect(response.body.error.details).toBeUndefined();
  });

  it("GET /api/v1/tasks/:id returns 400 for an invalid id", async () => {
    const response = await request(app).get("/api/v1/tasks/not-a-uuid");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: "id" })]),
    );
  });

  it("PATCH /api/v1/tasks/:id updates a task", async () => {
    const created = await request(app)
      .post("/api/v1/tasks")
      .send({ title: "Draft", status: "todo" });

    const response = await request(app)
      .patch(`/api/v1/tasks/${created.body.id}`)
      .send({ status: "in_progress", description: "Working" });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: created.body.id,
      title: "Draft",
      status: "in_progress",
      description: "Working",
    });
  });

  it("PATCH /api/v1/tasks/:id returns 400 when no valid fields are provided", async () => {
    const created = await request(app).post("/api/v1/tasks").send({ title: "Draft" });

    const response = await request(app).patch(`/api/v1/tasks/${created.body.id}`).send({});

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("PATCH /api/v1/tasks/:id returns 404 for a missing task", async () => {
    const response = await request(app)
      .patch("/api/v1/tasks/11111111-1111-4111-8111-111111111111")
      .send({ title: "Nope" });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("DELETE /api/v1/tasks/:id deletes a task", async () => {
    const created = await request(app).post("/api/v1/tasks").send({ title: "Delete me" });

    const response = await request(app).delete(`/api/v1/tasks/${created.body.id}`);
    expect(response.status).toBe(204);
    expect(response.text).toBe("");

    const list = await request(app).get("/api/v1/tasks");
    expect(list.body.data).toEqual([]);
  });

  it("DELETE /api/v1/tasks/:id returns 404 for a missing task", async () => {
    const response = await request(app).delete(
      "/api/v1/tasks/11111111-1111-4111-8111-111111111111",
    );

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({ code: "NOT_FOUND", message: "Task not found" });
    expect(response.body.error.requestId).toEqual(expect.any(String));
  });

  it("returns 400 MALFORMED_JSON for invalid JSON bodies", async () => {
    const response = await request(app)
      .post("/api/v1/tasks")
      .set("Content-Type", "application/json")
      .send("{");

    expect(response.status).toBe(400);
    expect(response.body.error).toMatchObject({
      code: "MALFORMED_JSON",
      message: "Malformed JSON body",
    });
    expect(response.body.error.requestId).toEqual(expect.any(String));
  });

  it("returns the fixed envelope for unknown routes", async () => {
    const response = await request(app).get("/api/v1/nope");

    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({ code: "NOT_FOUND", message: "Route not found" });
    expect(response.body.error.requestId).toEqual(expect.any(String));
  });
});
