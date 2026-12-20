import {
  createProject,
  getAllProjects,
  getProjectById,
  updateProjectById,
  deleteProjectById,
  normalizeProjectName,
} from "../services/projectServices.js";

const MIN_DESCRIPTION_LENGTH = 10;
const MAX_DESCRIPTION_LENGTH = 250;

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

function validateDescription(description) {
  if (typeof description !== "string") {
    return "Project description must be a string";
  }

  const trimmedDescription = description.trim();

  if (
    trimmedDescription.length > 0 &&
    (trimmedDescription.length < MIN_DESCRIPTION_LENGTH ||
      trimmedDescription.length > MAX_DESCRIPTION_LENGTH)
  ) {
    return `Project description must be between ${MIN_DESCRIPTION_LENGTH} and ${MAX_DESCRIPTION_LENGTH} characters`;
  }

  return null;
}

export async function postProjectController(req, res) {
  const { name, description = "" } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      status: "error",
      message: "Project name is required",
    });
  }

  const descriptionError = validateDescription(description);

  if (descriptionError) {
    return res.status(400).json({
      status: "error",
      message: descriptionError,
    });
  }

  try {
    const project = await createProject({
      userId: req.user.id,
      name: normalizeProjectName(name),
      description: description.trim(),
    });

    return res.status(201).json({
      status: "success",
      message: "Project created successfully",
      data: project,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({
        status: "error",
        message: "A project with this name already exists",
      });
    }

    throw error;
  }
}

export async function getAllProjectsController(req, res) {
  const projects = await getAllProjects(req.user.id);

  return res.status(200).json({
    status: "success",
    data: projects,
  });
}

export async function getProjectByIdController(req, res) {
  const project = await getProjectById(req.params.id, req.user.id);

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

    normalizedUpdates.name = normalizeProjectName(updates.name);
  }

  if ("description" in updates) {
    const descriptionError = validateDescription(updates.description);

    if (descriptionError) {
      return res.status(400).json({
        status: "error",
        message: descriptionError,
      });
    }

    normalizedUpdates.description = updates.description.trim();
  }

  try {
    const project = await updateProjectById(
      req.params.id,
      req.user.id,
      normalizedUpdates,
    );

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
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return res.status(409).json({
        status: "error",
        message: "A project with this name already exists",
      });
    }

    throw error;
  }
}

export async function deleteProjectController(req, res) {
  const result = await deleteProjectById(req.params.id, req.user.id);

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
