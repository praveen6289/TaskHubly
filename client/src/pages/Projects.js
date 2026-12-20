import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { getProjects, deleteProject, getTasks } from "../services/api.js";

import ProjectFormModal from "../features/projects/components/ProjectFormModal.js";
import ConfirmDialog from "../components/common/ConfirmDialog.js";

function getProjectFromResponse(response) {
  return (
    response?.data?.project ?? response?.data ?? response?.project ?? response
  );
}

function Projects() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  // Load projects and tasks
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

  // Open create project modal
  function handleCreateClick() {
    setError("");
    setEditingProject(null);
    setShowForm(true);
  }

  // Open edit project modal
  function handleEditClick(project) {
    setError("");
    setEditingProject(project);
    setShowForm(true);
  }

  // Close project form modal
  function handleCloseForm() {
    setShowForm(false);
    setEditingProject(null);
  }

  // Handle successful project creation or update
  async function handleProjectSaved(savedResponse) {
    const savedProject = getProjectFromResponse(savedResponse);

    if (savedProject?.id) {
      setProjects((current) => {
        const exists = current.some(
          (project) => project.id === savedProject.id,
        );

        if (exists) {
          return current.map((project) =>
            project.id === savedProject.id ? savedProject : project,
          );
        }

        return [savedProject, ...current];
      });
    } else {
      // Refresh if the modal does not return the saved project.
      try {
        const response = await getProjects();
        setProjects(response.data);
      } catch (err) {
        setError(
          err.message ||
            "Project saved, but the project list could not refresh.",
        );
      }
    }

    handleCloseForm();
  }

  // Calculate project task statistics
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

  // Open delete confirmation or block deletion
  function handleDelete(project) {
    const stats = getProjectStats(project.id);

    if (stats.total > 0) {
      setError(
        `Cannot delete "${project.name}" because it contains ${stats.total} task(s). Move or delete those tasks first.`,
      );
      return;
    }

    setError("");
    setDeleteTarget(project);
  }

  // Confirm project deletion
  async function confirmDelete() {
    if (!deleteTarget || deletingId !== null) {
      return;
    }

    const project = deleteTarget;

    setDeletingId(project.id);
    setError("");

    try {
      await deleteProject(project.id);

      setProjects((current) =>
        current.filter((item) => item.id !== project.id),
      );

      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || "Unable to delete the project.");
    } finally {
      setDeletingId(null);
    }
  }

  // Close delete confirmation
  function handleCancelDelete() {
    if (deletingId !== null) {
      return;
    }

    setDeleteTarget(null);
  }

  // Loading state
  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-state">Loading your projects...</div>
      </main>
    );
  }

  return (
    <main className="page-container projects-page">
      {/* Page Header */}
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

      {/* Error Message */}
      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {/* Projects Overview */}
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

        {/* Empty State */}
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
          /* Project Cards */
          <div className="projects-grid">
            {projects.map((project) => {
              const stats = getProjectStats(project.id);

              return (
                <article className="project-card" key={project.id}>
                  {/* Card Header */}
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

                  {/* Project Information */}
                  <h3 className="project-card-title">{project.name}</h3>

                  <p className="project-card-description">
                    {project.description || "No description provided."}
                  </p>

                  {/* Project Statistics */}
                  <div className="project-card-meta">
                    <span>{stats.total} tasks</span>
                    <span>{stats.completed} completed</span>
                  </div>

                  {/* Progress Bar */}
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
                      style={{
                        width: `${stats.progress}%`,
                      }}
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

      {/* Create / Edit Project Modal */}
      <ProjectFormModal
        open={showForm}
        project={editingProject}
        projects={projects}
        onClose={handleCloseForm}
        onSaved={handleProjectSaved}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete project?"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Project"
        cancelLabel="Cancel"
        onConfirm={confirmDelete}
        onCancel={handleCancelDelete}
        pending={deletingId !== null}
        variant="danger"
      />
    </main>
  );
}

export default Projects;
