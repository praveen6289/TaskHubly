import { useEffect, useState } from "react";
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
} from "../services/projectService.js";
import { getTasks } from "../services/taskService.js";
import { Link } from "react-router-dom";

const DESCRIPTION_MIN_LENGTH = 10;
const DESCRIPTION_MAX_LENGTH = 250;

function Projects() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      try {
        const [projectResponse, taskResponse] = await Promise.all([
          getProjects(controller.signal),
          getTasks(controller.signal),
        ]);

        setProjects(projectResponse.data);
        setTasks(taskResponse.data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load projects.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => controller.abort();
  }, []);

  function resetForm() {
    setFormData({ name: "", description: "" });
    setFieldErrors({});
    setEditingProjectId(null);
    setShowForm(false);
  }

  function handleInputChange(event) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [name]: "",
    }));
  }

  function handleCreateClick() {
    setError("");
    setFieldErrors({});
    setEditingProjectId(null);
    setFormData({ name: "", description: "" });
    setShowForm(true);
  }

  function handleEditClick(project) {
    setError("");
    setFieldErrors({});
    setEditingProjectId(project.id);
    setFormData({
      name: project.name || "",
      description: project.description || "",
    });
    setShowForm(true);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const name = formData.name.trim();
    const description = formData.description.trim();
    const errors = {};

    if (!name) {
      errors.name = "Project name is required.";
    } else if (name.length < 3) {
      errors.name = "Project name must contain at least 3 characters.";
    } else if (name.length > 100) {
      errors.name = "Project name cannot exceed 100 characters.";
    }

    if (description.length > 0 && description.length < DESCRIPTION_MIN_LENGTH) {
      errors.description = "Description must contain at least 10 characters.";
    } else if (description.length > DESCRIPTION_MAX_LENGTH) {
      errors.description = "Description cannot exceed 250 characters.";
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (editingProjectId !== null) {
        const response = await updateProject(editingProjectId, {
          name,
          description,
        });

        setProjects((current) =>
          current.map((project) =>
            project.id === editingProjectId ? response.data : project,
          ),
        );
      } else {
        const response = await createProject({ name, description });

        setProjects((current) => [response.data, ...current]);
      }

      resetForm();
    } catch (err) {
      setError(err.message || "Unable to save the project.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?`,
    );

    if (!confirmed) return;

    setDeletingId(project.id);
    setError("");

    try {
      await deleteProject(project.id);

      setProjects((current) =>
        current.filter((item) => item.id !== project.id),
      );
    } catch (err) {
      setError(err.message || "Unable to delete the project.");
    } finally {
      setDeletingId(null);
    }
  }

  function getProjectStats(projectId) {
    const projectTasks = tasks.filter((task) => task.projectId === projectId);

    const completed = projectTasks.filter(
      (task) => task.status === "done",
    ).length;

    const progress = projectTasks.length
      ? Math.round((completed / projectTasks.length) * 100)
      : 0;

    return {
      total: projectTasks.length,
      completed,
      progress,
    };
  }

  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-state">Loading your projects...</div>
      </main>
    );
  }

  return (
    <main className="page-container projects-page">
      <header className="page-header projects-page-header">
        <div>
          <span className="page-eyebrow">WORKSPACE</span>
          <h1>Projects</h1>
          <p>Organize your work and manage all your projects.</p>
        </div>

        <button
          className="primary-button"
          type="button"
          onClick={handleCreateClick}
        >
          + New Project
        </button>
      </header>

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {showForm && (
        <section className="project-form-card">
          <div className="project-form-heading">
            <div>
              <h2>
                {editingProjectId !== null
                  ? "Edit Project"
                  : "Create New Project"}
              </h2>
              <p>
                {editingProjectId !== null
                  ? "Update your project information."
                  : "Add a new project to your workspace."}
              </p>
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit} className="project-form" noValidate>
            <div className="form-group">
              <label htmlFor="project-name">
                Project Name <span className="required-mark">*</span>
              </label>

              <input
                id="project-name"
                name="name"
                type="text"
                placeholder="Enter project name"
                value={formData.name}
                onChange={handleInputChange}
                maxLength={100}
                className={fieldErrors.name ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? "project-name-error" : undefined
                }
              />

              {fieldErrors.name && (
                <p id="project-name-error" className="field-error" role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="project-description">
                Description <span className="optional-label">Optional</span>
              </label>

              <textarea
                id="project-description"
                name="description"
                placeholder="Describe your project"
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                minLength={DESCRIPTION_MIN_LENGTH}
                maxLength={DESCRIPTION_MAX_LENGTH}
                className={fieldErrors.description ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby="project-description-counter project-description-hint"
              />

              <div className="project-description-meta">
                <p id="project-description-hint" className="form-field-hint">
                  Leave empty or enter 10–250 characters.
                </p>

                <span
                  id="project-description-counter"
                  className="description-counter"
                  aria-live="polite"
                >
                  {formData.description.length} / {DESCRIPTION_MAX_LENGTH}
                </span>
              </div>

              {fieldErrors.description && (
                <p
                  id="project-description-error"
                  className="field-error"
                  role="alert"
                >
                  {fieldErrors.description}
                </p>
              )}
            </div>

            <div className="project-form-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="primary-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingProjectId !== null
                    ? "Save Changes"
                    : "Create Project"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="projects-overview">
        <div className="section-heading">
          <div>
            <h2>Your Projects</h2>
            <p>
              {projects.length} {projects.length === 1 ? "project" : "projects"}{" "}
              in your workspace.
            </p>
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="projects-empty-state">
            <h3>No projects yet</h3>
            <p>Create your first project to organize your tasks.</p>

            <button
              type="button"
              className="primary-button"
              onClick={handleCreateClick}
            >
              + Create Your First Project
            </button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => {
              const stats = getProjectStats(project.id);

              return (
                <article className="project-card" key={project.id}>
                  <div className="project-card-header">
                    <div className="project-icon">
                      <span>▣</span>
                    </div>

                    <div className="project-card-actions">
                      <Link
                        to={`/projects/${project.id}`}
                        className="project-action-button"
                        aria-label={`Open ${project.name}`}
                      >
                        Open
                      </Link>
                      <button
                        type="button"
                        className="project-action-button"
                        onClick={() => handleEditClick(project)}
                        disabled={deletingId === project.id}
                        aria-label={`Edit ${project.name}`}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="project-action-button delete-action"
                        onClick={() => handleDelete(project)}
                        disabled={deletingId === project.id}
                        aria-label={`Delete ${project.name}`}
                      >
                        {deletingId === project.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>

                  <h3 className="project-card-title">{project.name}</h3>

                  <p className="project-card-description">
                    {project.description || "No description provided."}
                  </p>

                  <div className="project-card-meta">
                    <span>{stats.total} tasks</span>
                    <span>{stats.completed} completed</span>
                  </div>

                  <div
                    className="project-progress-track"
                    role="progressbar"
                    aria-valuenow={stats.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${project.name} completion`}
                  >
                    <div
                      className="project-progress-fill"
                      style={{ width: `${stats.progress}%` }}
                    />
                  </div>

                  <div className="project-progress-label">
                    <span>Project progress</span>
                    <strong>{stats.progress}%</strong>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Projects;
