import { MongoClient } from "mongodb";
import { env } from "../../src/config/env.js";

const USER_ID = process.argv
  .find((arg) => arg.startsWith("--user-id="))
  ?.split("=")[1];

const APPLY = process.argv.includes("--apply");

if (!USER_ID) {
  console.error(
    "Usage: node scripts/ops/migrate-ownership.js --user-id=USER_ID [--apply]",
  );
  process.exit(1);
}

const client = new MongoClient(env.MONGODB_URI);

async function validateMigration(db, session = null) {
  const users = db.collection("users");
  const projects = db.collection("projects");
  const tasks = db.collection("tasks");

  const options = session ? { session } : {};

  const user = await users.findOne({ id: USER_ID }, options);

  if (!user) {
    throw new Error("Target user does not exist.");
  }

  const [projectCount, taskCount, projectsWithOwner, tasksWithOwner] =
    await Promise.all([
      projects.countDocuments({}, options),
      tasks.countDocuments({}, options),
      projects.countDocuments({ userId: { $exists: true } }, options),
      tasks.countDocuments({ userId: { $exists: true } }, options),
    ]);

  if (projectsWithOwner > 0 || tasksWithOwner > 0) {
    throw new Error(
      "Some records already contain userId. Automatic migration stopped to prevent reassignment.",
    );
  }

  const orphanTasks = await tasks
    .aggregate(
      [
        {
          $lookup: {
            from: "projects",
            localField: "projectId",
            foreignField: "id",
            as: "project",
          },
        },
        { $match: { project: { $size: 0 } } },
        { $count: "count" },
      ],
      options,
    )
    .toArray();

  const orphanCount = orphanTasks[0]?.count ?? 0;

  if (orphanCount > 0) {
    throw new Error(`Found ${orphanCount} orphan tasks. Migration stopped.`);
  }

  const projectRecords = await projects
    .find({}, { ...options, projection: { _id: 0, id: 1, name: 1 } })
    .toArray();

  const taskRecords = await tasks
    .find({}, { ...options, projection: { _id: 0, id: 1, projectId: 1 } })
    .toArray();

  return {
    user,
    projectCount,
    taskCount,
    projectRecords,
    taskRecords,
  };
}

async function migrateOwnership() {
  try {
    await client.connect();

    const db = client.db();

    console.log("\n========== OWNERSHIP MIGRATION ==========");
    console.log(`Mode: ${APPLY ? "APPLY" : "DRY RUN"}`);
    console.log(`Target user ID: ${USER_ID}`);

    if (!APPLY) {
      const result = await validateMigration(db);

      console.log("\nTarget account:");
      console.table([
        {
          id: result.user.id,
          name: result.user.name,
          email: result.user.email,
        },
      ]);

      console.log("\nProjects to update:");
      console.table(result.projectRecords);

      console.log("\nTasks to update:");
      console.table(result.taskRecords);

      console.log("\nMigration summary:");
      console.log({
        projectsToAssign: result.projectCount,
        tasksToAssign: result.taskCount,
        orphanTasks: 0,
      });

      console.log("\nDRY RUN COMPLETE. No database changes made.");
      console.log("Review the output before running with --apply.");
      return;
    }

    const session = client.startSession();

    try {
      await session.withTransaction(
        async () => {
          const result = await validateMigration(db, session);

          const projectResult = await db
            .collection("projects")
            .updateMany(
              { userId: { $exists: false } },
              { $set: { userId: USER_ID } },
              { session },
            );

          const taskResult = await db
            .collection("tasks")
            .updateMany(
              { userId: { $exists: false } },
              { $set: { userId: USER_ID } },
              { session },
            );

          if (
            projectResult.modifiedCount !== result.projectCount ||
            taskResult.modifiedCount !== result.taskCount
          ) {
            throw new Error(
              "Updated record counts did not match the validated counts. Transaction aborted.",
            );
          }

          const [remainingProjects, remainingTasks] = await Promise.all([
            db
              .collection("projects")
              .countDocuments({ userId: { $exists: false } }, { session }),
            db
              .collection("tasks")
              .countDocuments({ userId: { $exists: false } }, { session }),
          ]);

          if (remainingProjects !== 0 || remainingTasks !== 0) {
            throw new Error(
              "Ownership verification failed. Transaction aborted.",
            );
          }

          console.log("\nMigration applied inside transaction.");
          console.log({
            projectsAssigned: projectResult.modifiedCount,
            tasksAssigned: taskResult.modifiedCount,
          });
        },
        {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
          readPreference: "primary",
        },
      );
    } finally {
      await session.endSession();
    }

    console.log("\nOWNERSHIP MIGRATION COMPLETED.");
  } catch (error) {
    console.error("\nOWNERSHIP MIGRATION FAILED:");
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

migrateOwnership();
