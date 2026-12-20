const API_BASE_URL = "/api";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const responseText = await response.text();

  let data = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { message: responseText };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || "Something went wrong",
      response.status,
    );
  }

  return data;
}

// AUTH API

export async function registerUser(details) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export async function loginUser(credentials) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export async function getCurrentUser(signal) {
  return apiRequest("/auth/me", { signal });
}

export async function changePasswordUser(details) {
  return apiRequest("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(details),
  });
}

export async function logoutUser() {
  return apiRequest("/auth/logout", {
    method: "POST",
  });
}

// TASK API

export async function getTasks(signal) {
  return apiRequest("/tasks", { signal });
}

export async function getTaskById(taskId, signal) {
  return apiRequest(`/tasks/${taskId}`, { signal });
}

export async function createTask(task) {
  return apiRequest("/tasks", {
    method: "POST",
    body: JSON.stringify(task),
  });
}

export async function updateTask(taskId, updates) {
  return apiRequest(`/tasks/${taskId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export async function deleteTask(taskId) {
  return apiRequest(`/tasks/${taskId}`, {
    method: "DELETE",
  });
}

// PROJECT API

export async function getProjects(signal) {
  return apiRequest("/projects", { signal });
}

export async function getProjectById(projectId, signal) {
  return apiRequest(`/projects/${projectId}`, { signal });
}

export async function createProject(project) {
  return apiRequest("/projects", {
    method: "POST",
    body: JSON.stringify(project),
  });
}

export async function updateProject(projectId, updates) {
  return apiRequest(`/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export async function deleteProject(projectId) {
  return apiRequest(`/projects/${projectId}`, {
    method: "DELETE",
  });
}
