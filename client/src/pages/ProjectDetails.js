import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { getProjectById, getTasks } from "../services/api.js";
import CreateTask from "../components/CreateTask.js";

import styles from "./ProjectDetails.module.css";

const columns = [
  { status: "todo", title: "To Do" },
  { status: "in_progress", title: "In Progress" },
  { status: "done", title: "Done" },
];

function ProjectDetails() {
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProject = useCallback(
    async (signal) => {
      try {
        setLoading(true);
        setError("");

        const [projectResponse, taskResponse] = await Promise.all([
          getProjectById(id, signal),
          getTasks(signal),
        ]);

        if (signal?.aborted) return;

        setProject(projectResponse.data);
        setTasks(
          (taskResponse.data || []).filter((task) => task.projectId === id),
        );
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load project details.");
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();
    loadProject(controller.signal);

    return () => controller.abort();
  }, [loadProject]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const todo = tasks.filter((task) => task.status === "todo").length;
    const inProgress = tasks.filter(
      (task) => task.status === "in_progress",
    ).length;
    const completed = tasks.filter((task) => task.status === "done").length;

    return {
      total,
      todo,
      inProgress,
      completed,
      progress: total ? Math.round((completed / total) * 100) : 0,
    };
  }, [tasks]);

  function handleTaskCreated(task) {
    setTasks((current) => [task, ...current]);
  }

  if (loading) {
    return (
      <main className="page-container">
        <p className="loading-state">Loading project...</p>
      </main>
    );
  }

  if (error || !project) {
    return (
      <main className="page-container">
        <div className="error-message" role="alert">
          {error || "Project not found."}
        </div>
        <Link to="/projects">Back to Projects</Link>
      </main>
    );
  }

  return (
    <main className={`page-container ${styles.page}`}>
      <div className={styles.breadcrumb}>
        <Link to="/projects">Projects</Link>
        <span>/</span>
        <span>{project.name}</span>
      </div>

      <header className={styles.header}>
        <div>
          <span className="page-eyebrow">PROJECT OVERVIEW</span>
          <h1>{project.name}</h1>
          <p>{project.description || "No description provided."}</p>
        </div>

        <Link to="/projects" className="secondary-button">
          Back to Projects
        </Link>
      </header>

      <section className={styles.statsGrid} aria-label="Project task summary">
        <article className={styles.statCard}>
          <span>Total Tasks</span>
          <strong>{stats.total}</strong>
        </article>
        <article className={styles.statCard}>
          <span>To Do</span>
          <strong>{stats.todo}</strong>
        </article>
        <article className={styles.statCard}>
          <span>In Progress</span>
          <strong>{stats.inProgress}</strong>
        </article>
        <article className={styles.statCard}>
          <span>Completed</span>
          <strong>{stats.completed}</strong>
        </article>
      </section>

      <section className={styles.progressSection}>
        <div className={styles.progressHeading}>
          <h2>Project Progress</h2>
          <strong>{stats.progress}%</strong>
        </div>
        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-valuenow={stats.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Project completion"
        >
          <div
            className={styles.progressFill}
            style={{ width: `${stats.progress}%` }}
          />
        </div>
      </section>

      <CreateTask
        initialProjectId={id}
        lockProject
        onTaskCreated={handleTaskCreated}
      />

      <section className={styles.boardSection}>
        <div className={styles.boardHeading}>
          <div>
            <h2>Project Tasks</h2>
            <p>Tasks belonging to {project.name}.</p>
          </div>
          <span>{stats.total} tasks</span>
        </div>

        <div className={styles.board}>
          {columns.map((column) => {
            const columnTasks = tasks.filter(
              (task) => task.status === column.status,
            );

            return (
              <section
                className={styles.column}
                key={column.status}
                aria-label={column.title}
              >
                <div className={styles.columnHeading}>
                  <h3>{column.title}</h3>
                  <span>{columnTasks.length}</span>
                </div>

                {columnTasks.length === 0 ? (
                  <div className={styles.emptyColumn}>No tasks here yet</div>
                ) : (
                  <div className={styles.taskList}>
                    {columnTasks.map((task) => (
                      <article className={styles.taskCard} key={task.id}>
                        <span className={styles.taskStatus}>
                          {column.title}
                        </span>
                        <h4>{task.title}</h4>
                        <p>{task.description || "No description provided."}</p>
                        <Link to={`/tasks/${task.id}`}>View Details</Link>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </section>
    </main>
  );
}

export default ProjectDetails;
