import { v4 as uuid } from "uuid";
import { getDatabase, runInTransaction } from "../config/database.js";

const tasksCollection = () => getDatabase().collection("tasks");
const projectsCollection = () => getDatabase().collection("projects");

function normalizeTask(task) {
  if (!task) {
    return null;
  }

  const { completed, ...rest } = task;

  return {
    ...rest,
    status: task.status ?? (completed === true ? "done" : "todo"),
  };
}

async function lockProjectForTaskWrite(projectId, userId, session) {
  return projectsCollection().findOneAndUpdate(
    { id: projectId, userId },
    { $inc: { _taskMutationVersion: 1 } },
    {
      session,
      returnDocument: "after",
    },
  );
}

async function lockProjectsForTaskReassignment(
  sourceProjectId,
  destinationProjectId,
  userId,
  session,
) {
  // Lock in a consistent order to reduce transaction conflicts.
  const projectIds = [
    ...new Set([sourceProjectId, destinationProjectId]),
  ].sort();

  for (const projectId of projectIds) {
    const project = await lockProjectForTaskWrite(projectId, userId, session);

    if (!project) {
      return false;
    }
  }

  return true;
}

export async function createTask({
  userId,
  title,
  description = "",
  projectId,
  startAt,
  endAt,
}) {
  return runInTransaction(async (session) => {
    const project = await lockProjectForTaskWrite(projectId, userId, session);

    if (!project) {
      return { projectNotFound: true };
    }

    const now = new Date();

    const task = {
      id: uuid(),
      userId,
      title,
      description,
      projectId,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      status: "todo",
      createdAt: now,
      updatedAt: now,
    };

    await tasksCollection().insertOne(task, { session });

    return task;
  });
}

export async function getAllTasks(userId) {
  const tasks = await tasksCollection()
    .find({ userId })
    .sort({ createdAt: -1 })
    .toArray();

  return tasks.map(normalizeTask);
}

export async function getTaskById(id, userId) {
  const task = await tasksCollection().findOne({ id, userId });

  return normalizeTask(task);
}

export async function updateTaskById(id, userId, updates) {
  return runInTransaction(async (session) => {
    const existingTask = await tasksCollection().findOne(
      { id, userId },
      { session },
    );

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

    if (typeof updates.projectId === "string") {
      const projectsLocked = await lockProjectsForTaskReassignment(
        existingTask.projectId,
        updates.projectId,
        userId,
        session,
      );

      if (!projectsLocked) {
        return { projectNotFound: true };
      }
    }

    const updateDocument = {
      ...updates,
      updatedAt: new Date(),
    };

    await tasksCollection().updateOne(
      { id, userId },
      {
        $set: updateDocument,
        $unset: { completed: "" },
      },
      { session },
    );

    const updatedTask = await tasksCollection().findOne(
      { id, userId },
      { session },
    );

    return normalizeTask(updatedTask);
  });
}

export async function deleteTaskById(id, userId) {
  return runInTransaction(async (session) => {
    const task = await tasksCollection().findOne({ id, userId }, { session });

    if (!task) {
      return false;
    }

    const project = await lockProjectForTaskWrite(
      task.projectId,
      userId,
      session,
    );

    if (!project) {
      return false;
    }

    const result = await tasksCollection().deleteOne(
      { id, userId },
      { session },
    );

    return result.deletedCount === 1;
  });
}
