import {
  createTask,
  getAllTasks,
  getTaskById,
  updateTaskById,
  deleteTaskById,
} from "../services/taskServices.js";

import { getProjectById } from "../services/projectServices.js";

const allowedStatuses = ["todo", "in_progress", "done"];

export async function postTaskController(req, res) {
  const { title, description = "", projectId, startAt, endAt } = req.body ?? {};

  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({
      status: "error",
      message: "Task title is required",
    });
  }

  if (typeof description !== "string") {
    return res.status(400).json({
      status: "error",
      message: "Task description must be a string",
    });
  }

  if (typeof projectId !== "string" || !projectId.trim()) {
    return res.status(400).json({
      status: "error",
      message: "Invalid project ID",
    });
  }

  const parsedStartAt = new Date(startAt);
  const parsedEndAt = new Date(endAt);

  if (
    typeof startAt !== "string" ||
    !startAt.trim() ||
    Number.isNaN(parsedStartAt.getTime())
  ) {
    return res.status(400).json({
      status: "error",
      message: "A valid task start date and time are required",
    });
  }

  if (
    typeof endAt !== "string" ||
    !endAt.trim() ||
    Number.isNaN(parsedEndAt.getTime())
  ) {
    return res.status(400).json({
      status: "error",
      message: "A valid task end date and time are required",
    });
  }

  if (parsedEndAt <= parsedStartAt) {
    return res.status(400).json({
      status: "error",
      message: "Task end date and time must be later than the start",
    });
  }

  const task = await createTask({
    userId: req.user.id,
    title: title.trim(),
    description: description.trim(),
    projectId: projectId.trim(),
    startAt: parsedStartAt,
    endAt: parsedEndAt,
  });

  if (task?.projectNotFound) {
    return res.status(400).json({
      status: "error",
      message: "Project not found",
    });
  }

  return res.status(201).json({
    status: "success",
    message: "Task created successfully",
    data: task,
  });
}

export async function getAllTasksController(req, res) {
  const tasks = await getAllTasks(req.user.id);

  return res.status(200).json({
    status: "success",
    data: tasks,
  });
}

export async function getTaskByIdController(req, res) {
  const task = await getTaskById(req.params.id, req.user.id);

  if (!task) {
    return res.status(404).json({
      status: "error",
      message: "Task not found",
    });
  }

  return res.status(200).json({
    status: "success",
    data: task,
  });
}

export async function updateTaskController(req, res) {
  const updates = req.body;

  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    return res.status(400).json({
      status: "error",
      message: "Invalid request body",
    });
  }

  const allowedFields = [
    "title",
    "description",
    "projectId",
    "status",
    "startAt",
    "endAt",
  ];

  const fields = Object.keys(updates);

  if (
    fields.length === 0 ||
    fields.some((field) => !allowedFields.includes(field))
  ) {
    return res.status(400).json({
      status: "error",
      message: "Invalid or missing update fields",
    });
  }

  if (
    "title" in updates &&
    (typeof updates.title !== "string" || !updates.title.trim())
  ) {
    return res.status(400).json({
      status: "error",
      message: "Title must be a non-empty string",
    });
  }

  if ("description" in updates && typeof updates.description !== "string") {
    return res.status(400).json({
      status: "error",
      message: "Task description must be a string",
    });
  }

  if (
    "projectId" in updates &&
    (typeof updates.projectId !== "string" || !updates.projectId.trim())
  ) {
    return res.status(400).json({
      status: "error",
      message: "Invalid project ID",
    });
  }

  if ("status" in updates && !allowedStatuses.includes(updates.status)) {
    return res.status(400).json({
      status: "error",
      message: "Invalid task status",
    });
  }

  for (const field of ["startAt", "endAt"]) {
    if (
      field in updates &&
      (typeof updates[field] !== "string" || !updates[field].trim())
    ) {
      return res.status(400).json({
        status: "error",
        message: `Task ${field === "startAt" ? "start" : "end"} date and time must be a valid string`,
      });
    }
  }

  const existingTask = await getTaskById(req.params.id, req.user.id);

  if (!existingTask) {
    return res.status(404).json({
      status: "error",
      message: "Task not found",
    });
  }

  const startAt = updates.startAt ?? existingTask.startAt;
  const endAt = updates.endAt ?? existingTask.endAt;

  const parsedStartAt = new Date(startAt);
  const parsedEndAt = new Date(endAt);

  if (
    !startAt ||
    Number.isNaN(parsedStartAt.getTime()) ||
    !endAt ||
    Number.isNaN(parsedEndAt.getTime())
  ) {
    return res.status(400).json({
      status: "error",
      message: "Valid task start and end dates are required",
    });
  }

  if (parsedEndAt <= parsedStartAt) {
    return res.status(400).json({
      status: "error",
      message: "Task end must be later than task start",
    });
  }

  const normalizedUpdates = { ...updates };

  if (normalizedUpdates.title !== undefined) {
    normalizedUpdates.title = normalizedUpdates.title.trim();
  }

  if (normalizedUpdates.description !== undefined) {
    normalizedUpdates.description = normalizedUpdates.description.trim();
  }

  if (normalizedUpdates.projectId !== undefined) {
    normalizedUpdates.projectId = normalizedUpdates.projectId.trim();

    const project = await getProjectById(
      normalizedUpdates.projectId,
      req.user.id,
    );

    if (!project) {
      return res.status(400).json({
        status: "error",
        message: "Project not found",
      });
    }
  }

  if (normalizedUpdates.startAt !== undefined) {
    normalizedUpdates.startAt = parsedStartAt;
  }

  if (normalizedUpdates.endAt !== undefined) {
    normalizedUpdates.endAt = parsedEndAt;
  }

  const task = await updateTaskById(
    req.params.id,
    req.user.id,
    normalizedUpdates,
  );

  if (!task) {
    return res.status(404).json({
      status: "error",
      message: "Task not found",
    });
  }

  if (task.transitionError) {
    return res.status(400).json({
      status: "error",
      message: "Task status can only move forward",
    });
  }

  if (task.projectNotFound) {
    return res.status(400).json({
      status: "error",
      message: "Project not found",
    });
  }

  return res.status(200).json({
    status: "success",
    message: "Task updated successfully",
    data: task,
  });
}

export async function deleteTaskController(req, res) {
  const deleted = await deleteTaskById(req.params.id, req.user.id);

  if (!deleted) {
    return res.status(404).json({
      status: "error",
      message: "Task not found",
    });
  }

  return res.status(200).json({
    status: "success",
    message: "Task deleted successfully",
  });
}
