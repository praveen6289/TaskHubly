import { MongoClient } from "mongodb";
import { env } from "../../src/config/env.js";

const client = new MongoClient(env.MONGODB_URI);

async function inspectOwnership() {
  try {
    await client.connect();

    const db = client.db();

    const users = db.collection("users");
    const projects = db.collection("projects");
    const tasks = db.collection("tasks");

    const [
      userCount,
      projectCount,
      taskCount,
      projectsWithoutOwner,
      tasksWithoutOwner,
      projectsWithOwner,
      tasksWithOwner,
    ] = await Promise.all([
      users.countDocuments(),
      projects.countDocuments(),
      tasks.countDocuments(),
      projects.countDocuments({
        userId: { $exists: false },
      }),
      tasks.countDocuments({
        userId: { $exists: false },
      }),
      projects.countDocuments({
        userId: { $exists: true },
      }),
      tasks.countDocuments({
        userId: { $exists: true },
      }),
    ]);

    const accountList = await users
      .find(
        {},
        {
          projection: {
            _id: 0,
            id: 1,
            name: 1,
            email: 1,
            createdAt: 1,
          },
        },
      )
      .toArray();

    const orphanTasks = await tasks
      .aggregate([
        {
          $lookup: {
            from: "projects",
            localField: "projectId",
            foreignField: "id",
            as: "project",
          },
        },
        {
          $match: {
            project: { $size: 0 },
          },
        },
        {
          $count: "count",
        },
      ])
      .toArray();

    console.log("\n========== OWNERSHIP INSPECTION ==========");

    console.log({
      userCount,
      projectCount,
      taskCount,
      projectsWithoutOwner,
      tasksWithoutOwner,
      projectsWithOwner,
      tasksWithOwner,
      orphanTasks: orphanTasks[0]?.count ?? 0,
    });

    console.log("\n========== EXISTING USER ACCOUNTS ==========");

    console.table(accountList);

    console.log("\nREAD-ONLY INSPECTION COMPLETE.");
    console.log("No database records or indexes were modified.");
  } catch (error) {
    console.error("Ownership inspection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

inspectOwnership();
