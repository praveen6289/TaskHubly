async function apiRequest(url, options = {}) {
  const response = await fetch(url, options);

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || "API request failed");
  }

  return result;
}

// GET all tasks
export function getTasks(signal) {
  return apiRequest("/api/tasks", { signal });
}

// POST a new task
export function createTask(title) {
  return apiRequest("/api/tasks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ title }),
  });
}

// PATCH an existing task
export function updateTask(taskId, updates) {
  return apiRequest(`/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(updates),
  });
}

// DELETE a task
export function deleteTask(taskId) {
  return apiRequest(`/api/tasks/${taskId}`, {
    method: "DELETE",
  });
}

// GET a single task
export function getTaskById(taskId, signal) {
  return apiRequest(`/api/tasks/${taskId}`, {
    signal,
  });
}
