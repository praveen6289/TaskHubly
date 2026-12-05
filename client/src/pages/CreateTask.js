
import { useEffect, useState } from "react";
import { createTask } from "../services/taskService.js";
import { getProjects } from "../services/projectService.js";

function CreateTask({ onTaskCreated }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [projects, setProjects] = useState([]);

  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    const controller = new AbortController();

    async function loadProjects() {
      try {
        const response = await getProjects(controller.signal);
        setProjects(response.data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load projects.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingProjects(false);
        }
      }
    }

    loadProjects();

    return () => controller.abort();
  }, []);

  function handleTitleChange(event) {
    setTitle(event.target.value);

    setFieldErrors((current) => ({
      ...current,
      title: "",
    }));
  }

  function handleProjectChange(event) {
    setProjectId(event.target.value);

    setFieldErrors((current) => ({
      ...current,
      projectId: "",
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const errors = {};

    if (!trimmedTitle) {
      errors.title = "Task title is required.";
    } else if (trimmedTitle.length < 3) {
      errors.title = "Task title must contain at least 3 characters.";
    } else if (trimmedTitle.length > 150) {
      errors.title = "Task title cannot exceed 150 characters.";
    }

    if (!projectId) {
      errors.projectId = "Please select a project for this task.";
    } else if (!projects.some((project) => String(project.id) === projectId)) {
      errors.projectId = "Please select a valid project.";
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await createTask({
        title: trimmedTitle,
        description: trimmedDescription,
        projectId,
      });

      onTaskCreated(response.data);

      setTitle("");
      setDescription("");
      setProjectId("");
      setFieldErrors({});
    } catch (err) {
      setError(err.message || "Unable to create the task.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="create-task-card">
      <div className="create-task-heading">
        <div>
          <h2>Create New Task</h2>
          <p>Add a task to your workspace.</p>
        </div>
      </div>

      <form
        className="create-task-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="form-group form-title">
          <label htmlFor="task-title">
            Task Title <span className="required-mark">*</span>
          </label>

          <input
            id="task-title"
            name="title"
            type="text"
            className={`form-control ${fieldErrors.title ? "input-error" : ""}`}
            value={title}
            onChange={handleTitleChange}
            placeholder="What needs to be done?"
            maxLength={150}
            aria-invalid={Boolean(fieldErrors.title)}
            aria-describedby={
              fieldErrors.title ? "task-title-error" : undefined
            }
          />

          {fieldErrors.title && (
            <p id="task-title-error" className="field-error" role="alert">
              {fieldErrors.title}
            </p>
          )}
        </div>

        <div className="form-group form-description">
          <label htmlFor="task-description">
            Description <span className="optional-label">Optional</span>
          </label>

          <textarea
            id="task-description"
            name="description"
            className="form-control"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add some details about this task..."
            rows={3}
          />
        </div>

        <div className="form-group form-project">
          <label htmlFor="task-project">
            Project <span className="required-mark">*</span>
          </label>

          <select
            id="task-project"
            name="projectId"
            className={`form-control ${
              fieldErrors.projectId ? "input-error" : ""
            }`}
            value={projectId}
            onChange={handleProjectChange}
            disabled={loadingProjects || projects.length === 0}
            aria-invalid={Boolean(fieldErrors.projectId)}
            aria-describedby={
              fieldErrors.projectId ? "task-project-error" : undefined
            }
          >
            <option value="">
              {loadingProjects
                ? "Loading projects..."
                : projects.length === 0
                  ? "No projects available"
                  : "Select a project"}
            </option>

            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>

          {fieldErrors.projectId && (
            <p id="task-project-error" className="field-error" role="alert">
              {fieldErrors.projectId}
            </p>
          )}

          {!loadingProjects && projects.length === 0 && (
            <p className="form-field-hint">
              Create a project before adding a task.
            </p>
          )}
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}

        <div className="form-actions">
          <button
            className="primary-button create-button"
            type="submit"
            disabled={loading || loadingProjects || projects.length === 0}
          >
            {loading ? "Creating..." : "+ Create Task"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default CreateTask;
