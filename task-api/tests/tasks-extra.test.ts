import { afterAll, beforeEach, describe, expect, it } from "@jest/globals";
import request from "supertest";
import { app } from "./helpers/app.ts";
import { disconnectDatabase, prisma, resetDatabase } from "./helpers/db.ts";

describe("/api/v1/tasks extra coverage", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it("returns an empty page beyond the last page with correct meta", async () => {
    for (let i = 1; i <= 3; i += 1) {
      await request(app)
        .post("/api/v1/tasks")
        .send({ title: `Task ${i}`, userId: 1 });
    }

    const response = await request(app).get("/api/v1/tasks?page=2&pageSize=2&sort=title&order=asc");

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta).toMatchObject({
      page: 2,
      pageSize: 2,
      total: 3,
      totalPages: 2,
      sort: "title",
      order: "asc",
    });
  });

  it("filters by q and returns an empty list when nothing matches", async () => {
    await request(app).post("/api/v1/tasks").send({ title: "Alpha", userId: 1 });

    const response = await request(app).get("/api/v1/tasks?q=zzzz-no-match");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.total).toBe(0);
  });

  it("returns 400 VALIDATION_ERROR for invalid sort field", async () => {
    const response = await request(app).get("/api/v1/tasks?sort=notAField");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects malformed JSON with the standard envelope and no stack leak", async () => {
    const response = await request(app)
      .post("/api/v1/tasks")
      .set("Content-Type", "application/json")
      .send("{ not json");

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      error: { code: "MALFORMED_JSON", requestId: expect.any(String) },
    });
    expect(JSON.stringify(response.body)).not.toMatch(/stack|at\s+\w+/i);
  });

  it("returns 404 envelope for unknown route and includes requestId", async () => {
    const response = await request(app).get("/nope").set("x-request-id", "trace-404");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: "NOT_FOUND", message: "Route not found", requestId: "trace-404" },
    });
  });
});

it("covers create/update field mapping branches (dates, priority, description, status transitions)", async () => {
  const created = await request(app).post("/api/v1/tasks").send({
    title: "Mapped",
    description: "has desc",
    status: "done",
    dueDate: "2026-12-31T00:00:00.000Z",
    priority: 3,
    userId: 1,
  });
  expect(created.status).toBe(201);
  expect(created.body.completedAt).toEqual(expect.any(String));
  expect(created.body.dueDate).toBe("2026-12-31T00:00:00.000Z");
  expect(created.body.priority).toBe(3);

  // update: flip done -> todo (clears completedAt) and change other fields
  const cleared = await request(app).patch(`/api/v1/tasks/${created.body.id}`).send({
    status: "todo",
    title: "Mapped again",
    description: "changed",
    dueDate: "2027-06-01T00:00:00.000Z",
    priority: 1,
  });
  expect(cleared.status).toBe(200);
  expect(cleared.body.completedAt).toBeNull();
  expect(cleared.body.title).toBe("Mapped again");
  expect(cleared.body.dueDate).toBe("2027-06-01T00:00:00.000Z");
  expect(cleared.body.priority).toBe(1);

  // update: set userId and move todo -> done
  await prisma.user.create({ data: { id: 2, email: "u2@example.test", name: "U2" } });
  const updated = await request(app).patch(`/api/v1/tasks/${created.body.id}`).send({
    userId: 2,
    status: "done",
  });
  expect(updated.status).toBe(200);
  expect(updated.body.userId).toBe(2);
  expect(updated.body.completedAt).toEqual(expect.any(String));

  // update: done -> done keeps completedAt stable (no-op status branch)
  const again = await request(app)
    .patch(`/api/v1/tasks/${created.body.id}`)
    .send({ status: "done", title: "stable" });
  expect(again.status).toBe(200);
  expect(again.body.completedAt).toBe(updated.body.completedAt);
  expect(again.body.title).toBe("stable");
});
