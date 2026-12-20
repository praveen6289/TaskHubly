import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { randomUUID } from "node:crypto";

const testUri = process.env.TASKHUBLY_TEST_MONGODB_URI;

test(
  "MongoDB Atlas integration: CRUD, constraints and concurrency",
  { skip: !testUri },
  async () => {
    const parsedUri = new URL(testUri);

    const databaseName = decodeURIComponent(
      parsedUri.pathname.replace(/^\/+/, "").split("/")[0] || "",
    );

    if (!/(^|[_-])test($|[_-])/i.test(databaseName)) {
      throw new Error(
        "Refusing to run integration tests. Use a separate database named taskhubly_test.",
      );
    }

    process.env.MONGODB_URI = testUri;

    const {
      connectToDatabase,
      getDatabase,
      closeDatabaseConnection,
      runInTransaction,
    } = await import("../src/config/database.js");

    const { default: app } = await import("../src/app.js");
    const api = request.agent(app);
    const apiB = request.agent(app);

    await connectToDatabase();

    let userId;
    let userBId;

    try {
      const db = getDatabase();
      const projects = db.collection("projects");
      const tasks = db.collection("tasks");
      const email = `database-test-${randomUUID()}@example.com`;

      const registerResponse = await api.post("/api/auth/register").send({
        name: "Database Integration Test User",
        email,
        password: "TaskHublyTest@123",
      });

      assert.equal(registerResponse.status, 201);
      userId = registerResponse.body.data.user.id;
      assert.ok(userId);

      // Register an independent second user for tenant-isolation checks.
      const registerResponseB = await apiB.post("/api/auth/register").send({
        name: "Second Database Integration User",
        email: `database-test-b-${randomUUID()}@example.com`,
        password: "TaskHublyTest@123",
      });

      assert.equal(registerResponseB.status, 201);
      userBId = registerResponseB.body.data.user.id;
      assert.ok(userBId);

      // TRANSACTION ROLLBACK TEST
      const rollbackChecks = db.collection("phase6_rollback_checks");
      const rollbackId = randomUUID();

      await assert.rejects(
        runInTransaction(async (session) => {
          await rollbackChecks.insertOne(
            {
              id: rollbackId,
              value: "should be rolled back",
            },
            { session },
          );

          throw new Error("Intentional rollback test");
        }),
        /Intentional rollback test/,
      );

      const rolledBackRecord = await rollbackChecks.findOne({
        id: rollbackId,
      });

      assert.equal(
        rolledBackRecord,
        null,
        "Failed transaction must not leave partially inserted records",
      );

      // Clean up only these test users' previous records.
      const testUserIds = [userId, userBId];

      await Promise.all([
        projects.deleteMany({ userId: { $in: testUserIds } }),
        tasks.deleteMany({ userId: { $in: testUserIds } }),
      ]);

      // PROJECT CREATE
      const projectName = `Phase 6 Integration ${randomUUID()}`;

      const projectResponse = await api.post("/api/projects").send({
        name: `  ${projectName.replace(/ /g, "   ")}  `,
        description: "Integration test project",
      });

      assert.equal(projectResponse.status, 201);

      const projectId = projectResponse.body.data.id;

      assert.equal(projectResponse.body.data.name, projectName);

      // PROJECT LIST
      const projectList = await api.get("/api/projects");

      assert.equal(projectList.status, 200);
      assert.ok(
        projectList.body.data.some((project) => project.id === projectId),
      );

      // PROJECT GET BY ID
      const projectGet = await api.get(`/api/projects/${projectId}`);

      assert.equal(projectGet.status, 200);
      assert.equal(projectGet.body.data.id, projectId);

      // DUPLICATE PROJECT NAME
      const duplicateResponse = await api.post("/api/projects").send({
        name: projectName.toLowerCase(),
        description: "Another test project",
      });

      assert.equal(duplicateResponse.status, 409);

      // MULTI-USER PROJECT ISOLATION
      // User B may use the same project name because uniqueness is per user.
      const projectBResponse = await apiB.post("/api/projects").send({
        name: projectName,
        description: "Second user test project",
      });

      assert.equal(projectBResponse.status, 201);
      const projectBId = projectBResponse.body.data.id;

      const projectsB = await apiB.get("/api/projects");

      assert.equal(projectsB.status, 200);
      assert.ok(
        projectsB.body.data.some((project) => project.id === projectBId),
      );
      assert.ok(
        !projectsB.body.data.some((project) => project.id === projectId),
      );

      // User B cannot read, update, or delete User A's project.
      assert.equal((await apiB.get(`/api/projects/${projectId}`)).status, 404);

      assert.equal(
        (
          await apiB.patch(`/api/projects/${projectId}`).send({
            name: "Unauthorized project modification",
          })
        ).status,
        404,
      );

      assert.equal(
        (await apiB.delete(`/api/projects/${projectId}`)).status,
        404,
      );

      // User A cannot read, update, or delete User B's project.
      assert.equal((await api.get(`/api/projects/${projectBId}`)).status, 404);

      assert.equal(
        (
          await api.patch(`/api/projects/${projectBId}`).send({
            name: "Unauthorized project modification",
          })
        ).status,
        404,
      );

      assert.equal(
        (await api.delete(`/api/projects/${projectBId}`)).status,
        404,
      );

      // PROJECT UPDATE
      const updatedProjectName = `Phase 6 Updated Integration ${randomUUID()}`;

      const projectUpdate = await api.patch(`/api/projects/${projectId}`).send({
        name: updatedProjectName,
      });

      assert.equal(projectUpdate.status, 200);
      assert.equal(projectUpdate.body.data.name, updatedProjectName);

      // CREATE SECOND PROJECT
      const secondProjectResponse = await api.post("/api/projects").send({
        name: `Second Integration Project ${randomUUID()}`,
        description: "Second test project",
      });

      assert.equal(secondProjectResponse.status, 201);

      const secondProjectId = secondProjectResponse.body.data.id;

      // TASK CREATE
      const taskResponse = await api.post("/api/tasks").send({
        title: "Integration task",
        description: "Task used for integration verification",
        projectId,
        startAt: "2026-12-09T09:00:00.000Z",
        endAt: "2026-12-09T10:00:00.000Z",
      });

      assert.equal(taskResponse.status, 201);

      const taskId = taskResponse.body.data.id;

      // MULTI-USER TASK ISOLATION
      // User B cannot create a task under User A's project.
      const foreignProjectTask = await apiB.post("/api/tasks").send({
        title: "Unauthorized task",
        projectId,
        startAt: "2026-12-09T09:00:00.000Z",
        endAt: "2026-12-09T10:00:00.000Z",
      });

      assert.equal(foreignProjectTask.status, 400);

      // User B creates a task under their own project.
      const taskBResponse = await apiB.post("/api/tasks").send({
        title: "Second user task",
        description: "Second user isolation test task",
        projectId: projectBId,
        startAt: "2026-12-09T09:00:00.000Z",
        endAt: "2026-12-09T10:00:00.000Z",
      });

      assert.equal(taskBResponse.status, 201);
      const taskBId = taskBResponse.body.data.id;

      // User B must see only their own tasks.
      const tasksB = await apiB.get("/api/tasks");

      assert.equal(tasksB.status, 200);
      assert.ok(tasksB.body.data.some((task) => task.id === taskBId));
      assert.ok(!tasksB.body.data.some((task) => task.id === taskId));

      // User B cannot read, update, or delete User A's task.
      assert.equal((await apiB.get(`/api/tasks/${taskId}`)).status, 404);

      assert.equal(
        (
          await apiB.patch(`/api/tasks/${taskId}`).send({
            title: "Unauthorized task modification",
          })
        ).status,
        404,
      );

      assert.equal((await apiB.delete(`/api/tasks/${taskId}`)).status, 404);

      // User A cannot read, update, or delete User B's task.
      assert.equal((await api.get(`/api/tasks/${taskBId}`)).status, 404);

      assert.equal(
        (
          await api.patch(`/api/tasks/${taskBId}`).send({
            title: "Unauthorized task modification",
          })
        ).status,
        404,
      );

      assert.equal((await api.delete(`/api/tasks/${taskBId}`)).status, 404);

      // User B cannot reassign their task to User A's project.
      const foreignReassignment = await apiB
        .patch(`/api/tasks/${taskBId}`)
        .send({ projectId });

      assert.equal(foreignReassignment.status, 400);

      // TASK LIST
      const taskList = await api.get("/api/tasks");

      assert.equal(taskList.status, 200);
      assert.ok(taskList.body.data.some((task) => task.id === taskId));

      // TASK GET BY ID
      const taskGet = await api.get(`/api/tasks/${taskId}`);

      assert.equal(taskGet.status, 200);
      assert.equal(taskGet.body.data.id, taskId);

      // TASK UPDATE
      const taskUpdate = await api.patch(`/api/tasks/${taskId}`).send({
        title: "Updated integration task",
      });

      assert.equal(taskUpdate.status, 200);
      assert.equal(taskUpdate.body.data.title, "Updated integration task");

      // STATUS TRANSITIONS
      const startTask = await api.patch(`/api/tasks/${taskId}`).send({
        status: "in_progress",
      });

      assert.equal(startTask.status, 200);
      assert.equal(startTask.body.data.status, "in_progress");

      const completeTask = await api.patch(`/api/tasks/${taskId}`).send({
        status: "done",
      });

      assert.equal(completeTask.status, 200);
      assert.equal(completeTask.body.data.status, "done");

      // PROJECT WITH TASKS MUST NOT BE DELETED
      const blockedDelete = await api.delete(`/api/projects/${projectId}`);

      assert.equal(blockedDelete.status, 409);

      // TASK REASSIGNMENT
      const reassignment = await api.patch(`/api/tasks/${taskId}`).send({
        projectId: secondProjectId,
      });

      assert.equal(reassignment.status, 200);
      assert.equal(reassignment.body.data.projectId, secondProjectId);

      // OLD PROJECT CAN NOW BE DELETED
      const deleteFormerProject = await api.delete(
        `/api/projects/${projectId}`,
      );

      assert.equal(deleteFormerProject.status, 200);

      // TASK DELETE
      const deleteTask = await api.delete(`/api/tasks/${taskId}`);

      assert.equal(deleteTask.status, 200);

      // SECOND PROJECT DELETE
      const deleteSecondProject = await api.delete(
        `/api/projects/${secondProjectId}`,
      );

      assert.equal(deleteSecondProject.status, 200);

      // CREATE-VS-DELETE CONCURRENCY TEST
      for (let i = 0; i < 5; i += 1) {
        const raceProjectResponse = await api.post("/api/projects").send({
          name: `Concurrency Project ${i} ${randomUUID()}`,
          description: "Concurrency test project",
        });

        assert.equal(raceProjectResponse.status, 201);

        const raceProjectId = raceProjectResponse.body.data.id;

        const [createResult, deleteResult] = await Promise.all([
          api.post("/api/tasks").send({
            title: `Concurrent task ${i}`,
            description: "Concurrency test task",
            projectId: raceProjectId,
            startAt: "2026-12-09T11:00:00.000Z",
            endAt: "2026-12-09T12:00:00.000Z",
          }),

          api.delete(`/api/projects/${raceProjectId}`),
        ]);

        const taskCreationWon =
          createResult.status === 201 && deleteResult.status === 409;

        const deletionWon =
          createResult.status === 400 && deleteResult.status === 200;

        assert.ok(
          taskCreationWon || deletionWon,
          `Unexpected concurrent result: task=${createResult.status}, project=${deleteResult.status}`,
        );

        const remainingTasks = await tasks.countDocuments({
          projectId: raceProjectId,
          userId,
        });

        const remainingProject = await projects.findOne({
          id: raceProjectId,
          userId,
        });

        if (remainingTasks > 0) {
          assert.ok(
            remainingProject,
            "A project containing tasks must not be deleted",
          );
        } else {
          assert.equal(
            remainingProject,
            null,
            "A successfully deleted empty project should be absent",
          );
        }

        // Clean up this iteration.
        await tasks.deleteMany({
          projectId: raceProjectId,
          userId,
        });

        await projects.deleteOne({
          id: raceProjectId,
          userId,
        });
      }

      // TASK-DELETION-VS-PROJECT-DELETION CONCURRENCY TEST
      for (let i = 0; i < 5; i += 1) {
        const projectResponse = await api.post("/api/projects").send({
          name: `Task Delete Race Project ${i} ${randomUUID()}`,
          description: "Task deletion concurrency test",
        });

        assert.equal(projectResponse.status, 201);

        const projectId = projectResponse.body.data.id;

        const taskResponse = await api.post("/api/tasks").send({
          title: `Task Delete Race ${i}`,
          description: "Task used for deletion concurrency testing",
          projectId,
          startAt: "2026-12-09T15:00:00.000Z",
          endAt: "2026-12-09T16:00:00.000Z",
        });

        assert.equal(taskResponse.status, 201);

        const taskId = taskResponse.body.data.id;

        // Run task deletion and project deletion simultaneously.
        const [taskDeleteResult, projectDeleteResult] = await Promise.all([
          api.delete(`/api/tasks/${taskId}`),
          api.delete(`/api/projects/${projectId}`),
        ]);

        assert.equal(
          taskDeleteResult.status,
          200,
          `Task deletion failed in iteration ${i}`,
        );

        assert.ok(
          [200, 409].includes(projectDeleteResult.status),
          `Unexpected project deletion status: ${projectDeleteResult.status}`,
        );

        // The task must no longer exist.
        const remainingTask = await tasks.findOne({ id: taskId, userId });
        assert.equal(remainingTask, null);

        // A deleted project must be absent.
        // A blocked project deletion must leave the empty project intact.
        const remainingProject = await projects.findOne({
          id: projectId,
          userId,
        });

        if (projectDeleteResult.status === 200) {
          assert.equal(remainingProject, null);
        } else {
          assert.ok(
            remainingProject,
            "A rejected deletion must leave the project intact",
          );
        }

        // Clean up this iteration.
        await tasks.deleteOne({ id: taskId, userId });
        await projects.deleteOne({ id: projectId, userId });
      }

      // TASK REASSIGNMENT-VS-SOURCE-PROJECT DELETION CONCURRENCY TEST
      for (let i = 0; i < 5; i += 1) {
        const sourceProjectResponse = await api.post("/api/projects").send({
          name: `Reassignment Source ${i} ${randomUUID()}`,
          description: "Source project concurrency test",
        });

        assert.equal(sourceProjectResponse.status, 201);

        const sourceProjectId = sourceProjectResponse.body.data.id;

        const destinationProjectResponse = await api
          .post("/api/projects")
          .send({
            name: `Reassignment Destination ${i} ${randomUUID()}`,
            description: "Destination project concurrency test",
          });

        assert.equal(destinationProjectResponse.status, 201);

        const destinationProjectId = destinationProjectResponse.body.data.id;

        const taskCreateResponse = await api.post("/api/tasks").send({
          title: `Reassignment race task ${i}`,
          description: "Task used for reassignment concurrency testing",
          projectId: sourceProjectId,
          startAt: "2026-12-09T13:00:00.000Z",
          endAt: "2026-12-09T14:00:00.000Z",
        });

        assert.equal(taskCreateResponse.status, 201);

        const raceTaskId = taskCreateResponse.body.data.id;

        // Run reassignment and source-project deletion simultaneously.
        const [reassignmentResult, sourceDeleteResult] = await Promise.all([
          api.patch(`/api/tasks/${raceTaskId}`).send({
            projectId: destinationProjectId,
          }),

          api.delete(`/api/projects/${sourceProjectId}`),
        ]);

        assert.equal(
          reassignmentResult.status,
          200,
          `Task reassignment failed in iteration ${i}: ${reassignmentResult.status}`,
        );

        assert.ok(
          [200, 409].includes(sourceDeleteResult.status),
          `Unexpected source deletion status in iteration ${i}: ${sourceDeleteResult.status}`,
        );

        // Verify the task still exists and belongs to the destination.
        const finalTask = await tasks.findOne({
          id: raceTaskId,
          userId,
        });

        assert.ok(finalTask, "Reassigned task must still exist");

        assert.equal(
          finalTask.projectId,
          destinationProjectId,
          "Task must reference the destination project",
        );

        // Verify the source project state.
        const remainingSourceProject = await projects.findOne({
          id: sourceProjectId,
          userId,
        });

        const remainingSourceTasks = await tasks.countDocuments({
          projectId: sourceProjectId,
          userId,
        });

        assert.equal(
          remainingSourceTasks,
          0,
          "Source project must not retain the reassigned task",
        );

        if (sourceDeleteResult.status === 200) {
          assert.equal(
            remainingSourceProject,
            null,
            "Successfully deleted source project must be absent",
          );
        } else {
          assert.ok(
            remainingSourceProject,
            "A rejected deletion must leave the source project intact",
          );
        }

        // Clean up this iteration.
        await tasks.deleteOne({ id: raceTaskId, userId });

        await projects.deleteMany({
          id: {
            $in: [sourceProjectId, destinationProjectId],
          },
          userId,
        });
      }

      console.log("Atlas integration checks completed successfully.");
    } finally {
      const userIds = [userId, userBId].filter(Boolean);

      if (userIds.length > 0) {
        const cleanupDb = getDatabase();

        await Promise.all([
          cleanupDb.collection("tasks").deleteMany({
            userId: { $in: userIds },
          }),
          cleanupDb.collection("projects").deleteMany({
            userId: { $in: userIds },
          }),
          cleanupDb.collection("sessions").deleteMany({
            userId: { $in: userIds },
          }),
          cleanupDb.collection("users").deleteMany({
            id: { $in: userIds },
          }),
        ]);
      }

      await closeDatabaseConnection();
    }
  },
);
