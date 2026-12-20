import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { getTaskById, getProjects, deleteTask } from "../services/api.js";

import styles from "./TaskDetails.module.css";

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

function formatDateTime(value) {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadTaskDetails() {
      try {
        setLoading(true);
        setError("");

        const [taskResponse, projectResponse] = await Promise.all([
          getTaskById(id, controller.signal),
          getProjects(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setTask(taskResponse.data);
        setProjects(projectResponse.data || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load task details.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTaskDetails();

    return () => controller.abort();
  }, [id]);

  const projectName = useMemo(() => {
    if (!task) return "Unassigned";

    return (
      projects.find((project) => project.id === task.projectId)?.name ||
      "Unassigned"
    );
  }, [task, projects]);

  const isOverdue = useMemo(() => {
    if (!task?.endAt || task.status === "done") return false;

    const deadline = new Date(task.endAt);

    return !Number.isNaN(deadline.getTime()) && Date.now() > deadline.getTime();
  }, [task]);

  async function handleDelete() {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setDeleting(true);
      setError("");

      await deleteTask(id);

      navigate("/tasks", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to delete task.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className={styles.page}>
        <div className={styles.loading}>Loading task details...</div>
      </main>
    );
  }

  if (error && !task) {
    return (
      <main className={styles.page}>
        <div className={styles.error} role="alert">
          {error}
        </div>

        <Link to="/tasks" className={styles.backLink}>
          Back to My Tasks
        </Link>
      </main>
    );
  }

  if (!task) {
    return (
      <main className={styles.page}>
        <div className={styles.emptyState}>
          <h2>Task not found</h2>
          <p>This task may have been deleted or no longer exists.</p>
          <Link to="/tasks" className={styles.primaryButton}>
            Back to My Tasks
          </Link>
        </div>
      </main>
    );
  }

  const statusLabel = STATUS_LABELS[task.status] || task.status;

  return (
    <main className={styles.page}>
      <div className={styles.breadcrumb}>
        <Link to="/tasks">My Tasks</Link>
        <span>/</span>
        <span>Task Details</span>
      </div>

      <header className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>TASK OVERVIEW</span>
          <h1>Task Details</h1>
          <p>View and manage your task information.</p>
        </div>

        <Link to="/tasks" className={styles.secondaryButton}>
          Back to My Tasks
        </Link>
      </header>

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.titleSection}>
            <h2>{task.title}</h2>
            <span
              className={`${styles.statusBadge} ${
                styles[`status_${task.status}`] || ""
              }`}
            >
              {statusLabel}
            </span>
          </div>

          {isOverdue && <span className={styles.overdueBadge}>Overdue</span>}
        </div>

        <div className={styles.divider} />

        <div className={styles.section}>
          <h3>Description</h3>
          <p className={styles.description}>
            {task.description?.trim() || "No description provided."}
          </p>
        </div>

        <div className={styles.divider} />

        <div className={styles.infoGrid}>
          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Project</span>
            <strong>{projectName}</strong>
          </div>

          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Current Status</span>
            <strong>{statusLabel}</strong>
          </div>

          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>Start Date & Time</span>
            <strong>{formatDateTime(task.startAt)}</strong>
          </div>

          <div className={styles.infoItem}>
            <span className={styles.infoLabel}>End Date & Time</span>
            <strong>{formatDateTime(task.endAt)}</strong>
            {isOverdue && (
              <span className={styles.overdueText}>Deadline passed</span>
            )}
          </div>
        </div>

        <div className={styles.divider} />

        <footer className={styles.actions}>
          <Link to={`/tasks/${id}/edit`} className={styles.primaryButton}>
            Edit Task
          </Link>

          <button
            type="button"
            className={styles.deleteButton}
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete Task"}
          </button>
        </footer>
      </section>
    </main>
  );
}

export default TaskDetails;
