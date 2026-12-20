import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

const testUri = process.env.TASKHUBLY_TEST_MONGODB_URI;

let api;
let closeDatabaseConnection;
let getDatabase;
let userId;
let email;

before(async () => {
  if (!testUri) {
    throw new Error(
      "TASKHUBLY_TEST_MONGODB_URI is required for authenticated API tests.",
    );
  }

  const parsedUri = new URL(testUri);
  const databaseName = decodeURIComponent(
    parsedUri.pathname.replace(/^\/+/, "").split("/")[0] || "",
  );

  if (!/(^|[_-])test($|[_-])/i.test(databaseName)) {
    throw new Error("Refusing to run tests against a non-test database.");
  }

  process.env.MONGODB_URI = testUri;

  const database = await import("../src/config/database.js");
  closeDatabaseConnection = database.closeDatabaseConnection;
  getDatabase = database.getDatabase;

  await database.connectToDatabase();

  const { default: app } = await import("../src/app.js");
  api = request.agent(app);
  email = `app-test-${randomUUID()}@example.com`;

  const response = await api.post("/api/auth/register").send({
    name: "App Validation Test User",
    email,
    password: "TaskHublyTest@123",
  });

  assert.equal(response.status, 201);
  userId = response.body.data.user.id;
  assert.ok(userId);
});

after(async () => {
  if (userId) {
    const db = getDatabase();

    await Promise.all([
      db.collection("tasks").deleteMany({ userId }),
      db.collection("projects").deleteMany({ userId }),
      db.collection("sessions").deleteMany({ userId }),
      db.collection("users").deleteMany({ id: userId }),
    ]);
  }

  if (closeDatabaseConnection) {
    await closeDatabaseConnection();
  }
});

test("GET /api/health should return 200", async () => {
  const response = await api.get("/api/health");

  assert.equal(response.status, 200);
  assert.equal(response.body.status, "OK");
  assert.equal(response.body.message, "Taskhubly api is running");
});

test("Unknown route should return 404", async () => {
  const response = await api.get("/api/unknown");

  assert.equal(response.status, 404);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Route not found");
});

test("Response should include a unique request ID", async () => {
  const response = await api.get("/api/health");

  assert.equal(response.status, 200);
  assert.ok(response.headers["x-request-id"]);
  assert.equal(typeof response.headers["x-request-id"], "string");

  const secondResponse = await api.get("/api/health");

  assert.notEqual(
    response.headers["x-request-id"],
    secondResponse.headers["x-request-id"],
  );
});

test("Malformed JSON should return 400", async () => {
  const response = await api
    .post("/api/tasks")
    .set("Content-Type", "application/json")
    .send('{"title":');

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
});

test("POST task without title should return 400", async () => {
  const response = await api.post("/api/tasks").send({ completed: false });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Task title is required");
});

test("Empty and whitespace-only title should return 400", async () => {
  const response = await api.post("/api/tasks").send({ title: " " });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Task title is required");
});

test("Empty and whitespace-only titles should return 400", async () => {
  const invalidTitles = ["", "   ", "\t"];

  for (const title of invalidTitles) {
    const response = await api.post("/api/tasks").send({ title });

    assert.equal(response.status, 400);
    assert.equal(response.body.message, "Task title is required");
  }
});

test("Non-string task titles should return 400", async () => {
  const invalidTitles = [123, null, {}, []];

  for (const title of invalidTitles) {
    const response = await api.post("/api/tasks").send({ title });

    assert.equal(response.status, 400);
    assert.equal(response.body.status, "error");
    assert.equal(response.body.message, "Task title is required");
  }
});

test("PATCH with empty body should return 400", async () => {
  const response = await api.patch("/api/tasks/test-task-id").send({});

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Invalid or missing update fields");
});

test("PATCH with unsupported fields should return 400", async () => {
  const invalidUpdates = [
    { id: "new-id" },
    { createdAt: "2026-01-01" },
    { updatedAt: "2026-01-01" },
    { admin: true },
  ];

  for (const updates of invalidUpdates) {
    const response = await api.patch("/api/tasks/test-task-id").send(updates);

    assert.equal(response.status, 400);
    assert.equal(response.body.status, "error");
    assert.equal(response.body.message, "Invalid or missing update fields");
  }
});

test("PATCH with invalid field values should return 400", async () => {
  const invalidUpdates = [
    { title: "" },
    { title: "   " },
    { title: 123 },
    { completed: "true" },
    { completed: 1 },
  ];

  for (const updates of invalidUpdates) {
    const response = await api.patch("/api/tasks/test-task-id").send(updates);

    assert.equal(response.status, 400);
    assert.equal(response.body.status, "error");
  }
});

test("PATCH with an empty title should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ title: "   " });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Title must be a non-empty string");
});

test("PATCH with an empty title should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ title: "   " });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Title must be a non-empty string");
});

test("Unsupported HTTP method should return 404", async () => {
  const response = await api.put("/api/tasks");

  assert.equal(response.status, 404);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Route not found");
});

test("PATCH with null body should return 400", async () => {
  const response = await api.patch("/api/tasks/test-task-id").send(null);

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Invalid request body");
});

test("PATCH with array body should return 400", async () => {
  const response = await api.patch("/api/tasks/test-task-id").send(["invalid"]);

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Invalid request body");
});

test("PATCH without request body should return 400", async () => {
  const response = await api.patch("/api/tasks/test-task-id");

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Invalid request body");
});

test("PATCH with numeric title should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ title: 123 });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Title must be a non-empty string");
});

test("PATCH with null title should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ title: null });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Title must be a non-empty string");
});

test("PATCH with legacy completed field should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ completed: true });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Invalid or missing update fields");
});

test("PATCH with createdAt field should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ createdAt: "2026-01-01" });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Invalid or missing update fields");
});

test("GET unknown route should return 404", async () => {
  const response = await api.get("/api/unknown");

  assert.equal(response.status, 404);
  assert.equal(response.body.message, "Route not found");
});

test("POST with empty object should return 400", async () => {
  const response = await api.post("/api/tasks").send({});

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Task title is required");
});

test("POST with numeric title should return 400", async () => {
  const response = await api.post("/api/tasks").send({ title: 123 });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Task title is required");
});

test("PATCH with object title should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ title: { value: "Task" } });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Title must be a non-empty string");
});

test("Response should contain request ID header", async () => {
  const response = await api.get("/api/health");

  assert.equal(response.status, 200);
  assert.ok(response.headers["x-request-id"]);
});

test("Separate requests should have unique request IDs", async () => {
  const firstResponse = await api.get("/api/health");
  const secondResponse = await api.get("/api/health");

  assert.notEqual(
    firstResponse.headers["x-request-id"],
    secondResponse.headers["x-request-id"],
  );
});

test("POST project without name should return 400", async () => {
  const response = await api
    .post("/api/projects")
    .send({ description: "Project description" });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.equal(response.body.message, "Project name is required");
});

test("POST project with whitespace-only name should return 400", async () => {
  const response = await api.post("/api/projects").send({ name: "   " });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Project name is required");
});

test("POST project with non-string description should return 400", async () => {
  const response = await api
    .post("/api/projects")
    .send({ name: "TaskHubly", description: 123 });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
});

test("PATCH project with unsupported fields should return 400", async () => {
  const response = await api
    .patch("/api/projects/test-project-id")
    .send({ createdAt: "2026-01-01" });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Invalid or missing update fields");
});

test("PATCH project with empty name should return 400", async () => {
  const response = await api
    .patch("/api/projects/test-project-id")
    .send({ name: " " });

  assert.equal(response.status, 400);
  assert.equal(
    response.body.message,
    "Project name must be a non-empty string",
  );
});

test("POST task with invalid description should return 400", async () => {
  const response = await api
    .post("/api/tasks")
    .send({ title: "Test task", description: 123 });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Task description must be a string");
});

test("POST task with invalid project ID type should return 400", async () => {
  const response = await api
    .post("/api/tasks")
    .send({ title: "Test task", projectId: 123 });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Invalid project ID");
});

test("PATCH with invalid task status should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ status: "pending" });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Invalid task status");
});

test("PATCH with invalid project ID type should return 400", async () => {
  const response = await api
    .patch("/api/tasks/test-task-id")
    .send({ projectId: 123 });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Invalid project ID");
});

test("POST project rejects non-empty descriptions shorter than 10 characters", async () => {
  const response = await api
    .post("/api/projects")
    .send({ name: "Valid project", description: "short" });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.match(response.body.message, /between 10 and 250 characters/);
});

test("POST project rejects descriptions longer than 250 characters", async () => {
  const response = await api
    .post("/api/projects")
    .send({ name: "Valid project", description: "x".repeat(251) });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.match(response.body.message, /between 10 and 250 characters/);
});

test("PATCH project rejects non-empty descriptions shorter than 10 characters", async () => {
  const response = await api
    .patch("/api/projects/test-project-id")
    .send({ description: "short" });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.match(response.body.message, /between 10 and 250 characters/);
});

test("PATCH project rejects descriptions longer than 250 characters", async () => {
  const response = await api
    .patch("/api/projects/test-project-id")
    .send({ description: "x".repeat(251) });

  assert.equal(response.status, 400);
  assert.equal(response.body.status, "error");
  assert.match(response.body.message, /between 10 and 250 characters/);
});

test("PATCH task rejects non-string start and end dates", async () => {
  for (const updates of [{ startAt: 123 }, { endAt: null }]) {
    const response = await api.patch("/api/tasks/test-task-id").send(updates);

    assert.equal(response.status, 400);
    assert.equal(response.body.status, "error");
  }
});
