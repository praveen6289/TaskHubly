import { MongoClient } from "mongodb";
import { env } from "./env.js";

const client = new MongoClient(env.MONGODB_URI);
let database;

function normalizeProjectName(name) {
  return typeof name === "string"
    ? name.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US")
    : "";
}

async function ensureProjectNameIndex(db) {
  const projects = db.collection("projects");

  const existingProjects = await projects
    .find(
      {},
      {
        projection: {
          id: 1,
          userId: 1,
          name: 1,
          nameKey: 1,
        },
      },
    )
    .toArray();

  const seenNames = new Map();
  const operations = [];

  for (const project of existingProjects) {
    if (typeof project.userId !== "string" || !project.userId.trim()) {
      throw new Error(
        `Project ${project.id ?? "with unknown ID"} has no valid userId. Resolve ownership before starting the API.`,
      );
    }

    const nameKey = normalizeProjectName(project.name);

    if (!nameKey) {
      throw new Error(
        `Project ${project.id ?? "with unknown ID"} has an empty or invalid name.`,
      );
    }

    const ownershipKey = `${project.userId}\0${nameKey}`;
    const previousProjectId = seenNames.get(ownershipKey);

    if (previousProjectId) {
      throw new Error(
        `Duplicate project names found for user ${project.userId}: projects ${previousProjectId} and ${project.id}. Resolve the duplicate before starting the API.`,
      );
    }

    seenNames.set(ownershipKey, project.id);

    if (project.nameKey !== nameKey) {
      operations.push({
        updateOne: {
          filter: { _id: project._id },
          update: { $set: { nameKey } },
        },
      });
    }
  }

  if (operations.length > 0) {
    await projects.bulkWrite(operations, { ordered: true });
  }

  // Create the new per-user unique index first.
  await projects.createIndex(
    { userId: 1, nameKey: 1 },
    {
      unique: true,
      name: "uniq_projects_user_name_key",
    },
  );

  // Remove the previous global index only after the new index succeeds.
  const indexes = await projects.listIndexes().toArray();

  if (indexes.some((index) => index.name === "uniq_projects_name_key")) {
    await projects.dropIndex("uniq_projects_name_key");
  }
}

async function ensureAuthIndexes(db) {
  await db.collection("users").createIndex(
    { email: 1 },
    {
      unique: true,
      name: "uniq_users_email",
    },
  );

  await db.collection("sessions").createIndex(
    { tokenHash: 1 },
    {
      unique: true,
      name: "uniq_sessions_token_hash",
    },
  );

  await db.collection("sessions").createIndex(
    { expiresAt: 1 },
    {
      expireAfterSeconds: 0,
      name: "ttl_sessions_expires_at",
    },
  );
}

export async function connectToDatabase() {
  await client.connect();

  database = client.db();

  await database.command({ ping: 1 });

  await ensureProjectNameIndex(database);
  await ensureAuthIndexes(database);

  console.log("MongoDB connected successfully");

  return database;
}

export async function runInTransaction(callback) {
  const session = client.startSession();

  try {
    return await session.withTransaction(() => callback(session), {
      readConcern: { level: "snapshot" },
      writeConcern: { w: "majority" },
      readPreference: "primary",
    });
  } finally {
    await session.endSession();
  }
}

export function getDatabase() {
  if (!database) {
    throw new Error("Database is not connected");
  }

  return database;
}

export async function closeDatabaseConnection() {
  database = undefined;
  await client.close();
}
