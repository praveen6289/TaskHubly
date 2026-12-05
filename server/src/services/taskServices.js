import { v4 as uuid } from "uuid";
import { getDatabase } from "../config/database.js";

const tasksCollection = () => getDatabase().collection("tasks");

function normalizeTask(task) {
  if (!task) return null;

  const { completed, ...rest } = task;

  return {
    ...rest,
    status: task.status ?? (completed === true ? "done" : "todo"),
  };
}

export async function createTask({
  title,
  description = "",
  projectId,
  startAt,
  endAt,
}) {
  const now = new Date();

  const task = {
    id: uuid(),
    title,
    description,
    projectId,
    startAt: new Date(startAt),
    endAt: new Date(endAt),
    status: "todo",
    createdAt: now,
    updatedAt: now,
  };

  await tasksCollection().insertOne(task);

  return task;
}

export async function getAllTasks() {
  const tasks = await tasksCollection()
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  return tasks.map(normalizeTask);
}

export async function getTaskById(id) {
  const task = await tasksCollection().findOne({ id });
  return normalizeTask(task);
}

export async function updateTaskById(id, updates) {
  const existingTask = await tasksCollection().findOne({ id });

  if (!existingTask) {
    return null;
  }

  const currentTask = normalizeTask(existingTask);

  if (updates.status) {
    const allowedTransitions = {
      todo: ["in_progress"],
      in_progress: ["done"],
      done: [],
    };

    if (!allowedTransitions[currentTask.status]?.includes(updates.status)) {
      return { transitionError: true };
    }
  }

  const updateDocument = {
    ...updates,
    updatedAt: new Date(),
  };

  await tasksCollection().updateOne(
    { id },
    {
      $set: updateDocument,
      $unset: { completed: "" },
    },
  );

  const updatedTask = await tasksCollection().findOne({ id });
  return normalizeTask(updatedTask);
}

export async function deleteTaskById(id) {
  const result = await tasksCollection().deleteOne({ id });
  return result.deletedCount === 1;
}
