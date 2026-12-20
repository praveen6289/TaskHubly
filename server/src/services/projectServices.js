import { v4 as uuid } from "uuid";
import { getDatabase, runInTransaction } from "../config/database.js";

const projectsCollection = () => getDatabase().collection("projects");
const tasksCollection = () => getDatabase().collection("tasks");

export function normalizeProjectName(name) {
  return name.trim().replace(/\s+/g, " ");
}

export function createProjectNameKey(name) {
  return normalizeProjectName(name).toLocaleLowerCase("en-US");
}

export async function createProject({ userId, name, description = "" }) {
  const normalizedName = normalizeProjectName(name);
  const now = new Date();

  const project = {
    id: uuid(),
    userId,
    name: normalizedName,
    nameKey: createProjectNameKey(normalizedName),
    description,
    createdAt: now,
    updatedAt: now,
  };

  await projectsCollection().insertOne(project);

  return project;
}

export async function getAllProjects(userId) {
  return projectsCollection()
    .find({ userId })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function getProjectById(id, userId) {
  return projectsCollection().findOne({ id, userId });
}

export async function updateProjectById(id, userId, updates) {
  const normalizedUpdates = { ...updates };

  if (typeof normalizedUpdates.name === "string") {
    normalizedUpdates.name = normalizeProjectName(normalizedUpdates.name);
    normalizedUpdates.nameKey = createProjectNameKey(normalizedUpdates.name);
  }

  return projectsCollection().findOneAndUpdate(
    { id, userId },
    {
      $set: {
        ...normalizedUpdates,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );
}

/**
 * Project deletion and task creation/reassignment coordinate through
 * a write to the same project document inside a transaction.
 */
export async function deleteProjectById(id, userId) {
  return runInTransaction(async (session) => {
    const project = await projectsCollection().findOneAndUpdate(
      { id, userId },
      { $inc: { _taskMutationVersion: 1 } },
      {
        session,
        returnDocument: "after",
      },
    );

    if (!project) {
      return {
        deleted: false,
        reason: "not_found",
      };
    }

    const taskCount = await tasksCollection().countDocuments(
      { projectId: id, userId },
      { session },
    );

    if (taskCount > 0) {
      return {
        deleted: false,
        reason: "has_tasks",
        taskCount,
      };
    }

    const result = await projectsCollection().deleteOne(
      { id, userId },
      { session },
    );

    return {
      deleted: result.deletedCount === 1,
      reason: result.deletedCount === 1 ? null : "not_found",
    };
  });
}
