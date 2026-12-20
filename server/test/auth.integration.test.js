import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

const testUri = process.env.TASKHUBLY_TEST_MONGODB_URI;

test(
  "Authentication integration: register, duplicate email, login, session and logout",
  { skip: !testUri },
  async () => {
    const parsedUri = new URL(testUri);

    const databaseName = decodeURIComponent(
      parsedUri.pathname.replace(/^\/+/, "").split("/")[0] || "",
    );

    if (!/(^|[_-])test($|[_-])/i.test(databaseName)) {
      throw new Error(
        "Refusing to run authentication integration tests. Use a separate database named taskhubly_test.",
      );
    }

    process.env.MONGODB_URI = testUri;

    const { connectToDatabase, getDatabase, closeDatabaseConnection } =
      await import("../src/config/database.js");

    const { default: app } = await import("../src/app.js");

    await connectToDatabase();

    const db = getDatabase();
    const users = db.collection("users");
    const sessions = db.collection("sessions");

    const email = `auth-test-${randomUUID()}@example.com`;
    const password = "TaskHublyTest@123";
    let userId;

    try {
      // 1. UNAUTHENTICATED ACCESS
      const unauthenticatedResponse = await request(app).get("/api/auth/me");

      assert.equal(unauthenticatedResponse.status, 401);

      // 2. REGISTER
      const registerResponse = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Authentication Test User",
          email,
          password,
        });

      assert.equal(registerResponse.status, 201);
      assert.equal(registerResponse.body.status, "success");
      assert.equal(registerResponse.body.data.user.email, email);

      assert.ok(registerResponse.headers["set-cookie"]);

      const registeredUser = registerResponse.body.data.user;
      userId = registeredUser.id;

      assert.ok(userId);
      assert.equal("passwordHash" in registeredUser, false);

      const registrationCookie =
        registerResponse.headers["set-cookie"][0].split(";")[0];

      // 3. DUPLICATE EMAIL
      const duplicateResponse = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Duplicate User",
          email,
          password,
        });

      assert.equal(duplicateResponse.status, 409);

      // 4. CURRENT USER WITH REGISTRATION SESSION
      const meResponse = await request(app)
        .get("/api/auth/me")
        .set("Cookie", registrationCookie);

      assert.equal(meResponse.status, 200);
      assert.equal(meResponse.body.data.user.id, userId);

      // 5. LOGIN WITH WRONG PASSWORD
      const invalidLoginResponse = await request(app)
        .post("/api/auth/login")
        .send({
          email,
          password: "WrongPassword@123",
        });

      assert.equal(invalidLoginResponse.status, 401);

      // 6. LOGIN WITH CORRECT PASSWORD
      const loginResponse = await request(app).post("/api/auth/login").send({
        email,
        password,
      });

      assert.equal(loginResponse.status, 200);
      assert.equal(loginResponse.body.status, "success");
      assert.equal(loginResponse.body.data.user.id, userId);
      assert.ok(loginResponse.headers["set-cookie"]);

      const loginCookie = loginResponse.headers["set-cookie"][0].split(";")[0];

      // 7. CURRENT USER WITH LOGIN SESSION
      const authenticatedMeResponse = await request(app)
        .get("/api/auth/me")
        .set("Cookie", loginCookie);

      assert.equal(authenticatedMeResponse.status, 200);
      assert.equal(authenticatedMeResponse.body.data.user.id, userId);

      // 8. LOGOUT
      const logoutResponse = await request(app)
        .post("/api/auth/logout")
        .set("Cookie", loginCookie);

      assert.equal(logoutResponse.status, 200);
      assert.equal(logoutResponse.body.status, "success");

      // 9. VERIFY SESSION INVALIDATION
      const afterLogoutResponse = await request(app)
        .get("/api/auth/me")
        .set("Cookie", loginCookie);

      assert.equal(afterLogoutResponse.status, 401);

      console.log("Authentication integration checks completed successfully.");
    } finally {
      if (userId) {
        await sessions.deleteMany({ userId });
      }

      await users.deleteMany({ email });
      await closeDatabaseConnection();
    }
  },
);
