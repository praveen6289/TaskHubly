import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getTaskById, getProjects, updateTask } from "../services/api.js";

function toDateTimeLocal(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const timezoneOffset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

function EditTask() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    projectId: "",
    startAt: "",
    endAt: "",
  });

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        const [taskResponse, projectResponse] = await Promise.all([
          getTaskById(id, controller.signal),
          getProjects(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        const task = taskResponse.data;

        if (!task) {
          setError("Task not found.");
          return;
        }

        setProjects(projectResponse.data || []);

        setFormData({
          title: task.title || "",
          description: task.description || "",
          projectId: task.projectId || "",
          startAt: toDateTimeLocal(task.startAt),
          endAt: toDateTimeLocal(task.endAt),
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load task.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => controller.abort();
  }, [id]);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [name]: "",
    }));

    setError("");
  }

  function validateForm() {
    const errors = {};

    if (!formData.title.trim()) {
      errors.title = "Task title is required.";
    }

    if (!formData.projectId) {
      errors.projectId = "Please select a project.";
    }

    if (!formData.startAt) {
      errors.startAt = "Start date and time are required.";
    }

    if (!formData.endAt) {
      errors.endAt = "End date and time are required.";
    }

    const startDate = new Date(formData.startAt);
    const endDate = new Date(formData.endAt);

    if (
      formData.startAt &&
      formData.endAt &&
      !Number.isNaN(startDate.getTime()) &&
      !Number.isNaN(endDate.getTime()) &&
      endDate <= startDate
    ) {
      errors.endAt = "End date and time must be later than the start.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!validateForm()) return;

    setSaving(true);
    setError("");

    try {
      const updates = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        projectId: formData.projectId,
        startAt: new Date(formData.startAt).toISOString(),
        endAt: new Date(formData.endAt).toISOString(),
      };

      await updateTask(id, updates);

      navigate(`/tasks/${id}`);
    } catch (err) {
      setError(err.message || "Unable to update task.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="page-container">
        <p className="loading-state">Loading task...</p>
      </main>
    );
  }

  if (error && !formData.title) {
    return (
      <main className="page-container">
        <div className="error-message" role="alert">
          {error}
        </div>

        <Link to="/tasks" className="details-link">
          Back to My Tasks
        </Link>
      </main>
    );
  }

  return (
    <main className="page-container">
      <section className="create-task-card">
        <div className="create-task-heading">
          <div>
            <h2>Edit Task</h2>
            <p>Update your task details and schedule.</p>
          </div>
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <form className="create-task-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="edit-task-title">Task Title</label>

            <input
              id="edit-task-title"
              className="form-control"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="What needs to be done?"
              required
              disabled={saving}
            />

            {fieldErrors.title && (
              <p className="field-error" role="alert">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-task-description">Description</label>

            <textarea
              id="edit-task-description"
              className="form-control"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Add details about this task..."
              rows={4}
              disabled={saving}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-task-project">Project</label>

            <select
              id="edit-task-project"
              className="form-control"
              name="projectId"
              value={formData.projectId}
              onChange={handleChange}
              required
              disabled={saving}
            >
              <option value="">Select a project</option>

              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>

            {fieldErrors.projectId && (
              <p className="field-error" role="alert">
                {fieldErrors.projectId}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-task-start">Start Date & Time</label>

            <input
              id="edit-task-start"
              className="form-control"
              type="datetime-local"
              name="startAt"
              value={formData.startAt}
              onChange={handleChange}
              required
              disabled={saving}
            />

            {fieldErrors.startAt && (
              <p className="field-error" role="alert">
                {fieldErrors.startAt}
              </p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-task-end">End Date & Time</label>

            <input
              id="edit-task-end"
              className="form-control"
              type="datetime-local"
              name="endAt"
              value={formData.endAt}
              onChange={handleChange}
              required
              disabled={saving}
            />

            {fieldErrors.endAt && (
              <p className="field-error" role="alert">
                {fieldErrors.endAt}
              </p>
            )}
          </div>

          <div className="task-form-actions">
            <Link
              to={`/tasks/${id}`}
              className="secondary-button"
              aria-disabled={saving}
            >
              Cancel
            </Link>

            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

export default EditTask;
