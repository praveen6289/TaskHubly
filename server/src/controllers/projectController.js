import {
  createProject,
  getAllProjects,
  getProjectById,
  updateProjectById,
  deleteProjectById,
} from "../services/projectServices.js";

export async function postProjectController(req, res) {
  const { name, description = "" } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      status: "error",
      message: "Project name is required",
    });
  }

  if (typeof description !== "string") {
    return res.status(400).json({
      status: "error",
      message: "Project description must be a string",
    });
  }

  const project = await createProject({
    name: name.trim(),
    description: description.trim(),
  });

  return res.status(201).json({
    status: "success",
    message: "Project created successfully",
    data: project,
  });
}

export async function getAllProjectsController(req, res) {
  const projects = await getAllProjects();

  return res.status(200).json({
    status: "success",
    data: projects,
  });
}

export async function getProjectByIdController(req, res) {
  const project = await getProjectById(req.params.id);

  if (!project) {
    return res.status(404).json({
      status: "error",
      message: "Project not found",
    });
  }

  return res.status(200).json({
    status: "success",
    data: project,
  });
}

export async function updateProjectController(req, res) {
  const updates = req.body;

  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    return res.status(400).json({
      status: "error",
      message: "Invalid request body",
    });
  }

  const allowedFields = ["name", "description"];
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

  const normalizedUpdates = {};

  if ("name" in updates) {
    if (typeof updates.name !== "string" || !updates.name.trim()) {
      return res.status(400).json({
        status: "error",
        message: "Project name must be a non-empty string",
      });
    }

    normalizedUpdates.name = updates.name.trim();
  }

  if ("description" in updates) {
    if (typeof updates.description !== "string") {
      return res.status(400).json({
        status: "error",
        message: "Project description must be a string",
      });
    }

    normalizedUpdates.description = updates.description.trim();
  }

  const project = await updateProjectById(req.params.id, normalizedUpdates);

  if (!project) {
    return res.status(404).json({
      status: "error",
      message: "Project not found",
    });
  }

  return res.status(200).json({
    status: "success",
    message: "Project updated successfully",
    data: project,
  });
}

export async function deleteProjectController(req, res) {
  const result = await deleteProjectById(req.params.id);

  if (result.reason === "not_found") {
    return res.status(404).json({
      status: "error",
      message: "Project not found",
    });
  }

  if (result.reason === "has_tasks") {
    return res.status(409).json({
      status: "error",
      message: "Cannot delete a project that contains tasks",
      taskCount: result.taskCount,
    });
  }

  return res.status(200).json({
    status: "success",
    message: "Project deleted successfully",
  });
}
