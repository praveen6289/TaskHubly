import { v4 as uuid } from "uuid";
import { getDatabase } from "../config/database.js";

const projectsCollection = () => getDatabase().collection("projects");
const tasksCollection = () => getDatabase().collection("tasks");

export async function createProject({ name, description = "" }) {
  const now = new Date();

  const project = {
    id: uuid(),
    name,
    description,
    createdAt: now,
    updatedAt: now,
  };

  await projectsCollection().insertOne(project);
  return project;
}

export async function getAllProjects() {
  return projectsCollection().find({}).sort({ createdAt: -1 }).toArray();
}

export async function getProjectById(id) {
  return projectsCollection().findOne({ id });
}

export async function updateProjectById(id, updates) {
  const result = await projectsCollection().findOneAndUpdate(
    { id },
    {
      $set: {
        ...updates,
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  return result;
}

export async function deleteProjectById(id) {
  const project = await getProjectById(id);

  if (!project) {
    return {
      deleted: false,
      reason: "not_found",
    };
  }

  const taskCount = await tasksCollection().countDocuments({
    projectId: id,
  });

  if (taskCount > 0) {
    return {
      deleted: false,
      reason: "has_tasks",
      taskCount,
    };
  }

  const result = await projectsCollection().deleteOne({ id });

  return {
    deleted: result.deletedCount === 1,
    reason: result.deletedCount === 1 ? null : "not_found",
  };
}
