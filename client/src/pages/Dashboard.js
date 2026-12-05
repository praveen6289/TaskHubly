import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getProjects, getTasks } from "../services/api.js";
import styles from "./Dashboard.module.css";

const STATUS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Completed",
};

function formatDateTime(value) {
  if (!value) return "No deadline";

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

function Dashboard() {
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      try {
        setLoading(true);
        setError("");

        const [taskResponse, projectResponse] = await Promise.all([
          getTasks(controller.signal),
          getProjects(controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setTasks(taskResponse.data || []);
        setProjects(projectResponse.data || []);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load dashboard data.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => controller.abort();
  }, []);

  const summary = useMemo(() => {
    return {
      total: tasks.length,
      todo: tasks.filter((task) => task.status === "todo").length,
      inProgress: tasks.filter((task) => task.status === "in_progress").length,
      completed: tasks.filter((task) => task.status === "done").length,
    };
  }, [tasks]);

  const projectSummaries = useMemo(() => {
    return projects.map((project) => {
      const projectTasks = tasks.filter(
        (task) => task.projectId === project.id,
      );

      const completed = projectTasks.filter(
        (task) => task.status === "done",
      ).length;

      const progress = projectTasks.length
        ? Math.round((completed / projectTasks.length) * 100)
        : 0;

      return {
        ...project,
        totalTasks: projectTasks.length,
        completedTasks: completed,
        progress,
      };
    });
  }, [projects, tasks]);

  const upcomingDeadlines = useMemo(() => {
    const now = Date.now();

    return tasks
      .filter((task) => {
        if (!task.endAt || task.status === "done") return false;

        const deadline = new Date(task.endAt).getTime();

        return !Number.isNaN(deadline) && deadline >= now;
      })
      .sort((a, b) => new Date(a.endAt).getTime() - new Date(b.endAt).getTime())
      .slice(0, 5);
  }, [tasks]);

  const overdueTasks = useMemo(() => {
    const now = Date.now();

    return tasks
      .filter((task) => {
        if (!task.endAt || task.status === "done") return false;

        const deadline = new Date(task.endAt).getTime();

        return !Number.isNaN(deadline) && deadline < now;
      })
      .sort(
        (a, b) => new Date(a.endAt).getTime() - new Date(b.endAt).getTime(),
      );
  }, [tasks]);

  function getProjectName(projectId) {
    return (
      projects.find((project) => project.id === projectId)?.name || "Unassigned"
    );
  }

  function openTask(taskId) {
    navigate(`/tasks/${taskId}`);
  }

  if (loading) {
    return (
      <main className={styles.page}>
        <div className={styles.loading}>Loading your dashboard...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className={styles.page}>
        <div className={styles.error} role="alert">
          {error}
        </div>
        <button
          className={styles.primaryButton}
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </main>
    );
  }

  const summaryCards = [
    {
      label: "Total Tasks",
      value: summary.total,
      description: "All your tasks",
      status: "all",
      className: styles.totalCard,
    },
    {
      label: "To Do",
      value: summary.todo,
      description: "Not started",
      status: "todo",
      className: styles.todoCard,
    },
    {
      label: "In Progress",
      value: summary.inProgress,
      description: "Currently active",
      status: "in_progress",
      className: styles.progressCard,
    },
    {
      label: "Completed",
      value: summary.completed,
      description: "Successfully finished",
      status: "done",
      className: styles.completedCard,
    },
  ];

  return (
    <main className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <span className={styles.eyebrow}>WORKSPACE</span>
          <h1>Dashboard</h1>
          <p>Here's an overview of your projects and tasks.</p>
        </div>

        <Link to="/projects" className={styles.secondaryButton}>
          View Projects
        </Link>
      </header>

      <section className={styles.summaryGrid} aria-label="Task summary">
        {summaryCards.map((card) => (
          <button
            key={card.status}
            type="button"
            className={`${styles.summaryCard} ${card.className}`}
            onClick={() =>
              navigate(
                card.status === "all"
                  ? "/tasks"
                  : `/tasks?status=${card.status}`,
              )
            }
          >
            <span className={styles.cardLabel}>{card.label}</span>
            <strong className={styles.cardValue}>{card.value}</strong>
            <span className={styles.cardDescription}>{card.description}</span>
          </button>
        ))}
      </section>

      {overdueTasks.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <div>
              <h2>Overdue Tasks</h2>
              <p>These tasks have passed their deadlines.</p>
            </div>
            <span className={styles.overdueCount}>
              {overdueTasks.length} overdue
            </span>
          </div>

          <div className={styles.taskList}>
            {overdueTasks.map((task) => (
              <button
                type="button"
                key={task.id}
                className={styles.overdueItem}
                onClick={() => openTask(task.id)}
              >
                <span className={styles.taskInformation}>
                  <strong>{task.title}</strong>
                  <span>{getProjectName(task.projectId)}</span>
                </span>

                <span className={styles.deadlineInformation}>
                  <span className={styles.overdueLabel}>Overdue</span>
                  <span>{formatDateTime(task.endAt)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Upcoming Deadlines</h2>
            <p>Your next scheduled task deadlines.</p>
          </div>
          <Link to="/tasks" className={styles.textLink}>
            View all tasks
          </Link>
        </div>

        {upcomingDeadlines.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>No upcoming deadlines</h3>
            <p>Tasks with future deadlines will appear here.</p>
          </div>
        ) : (
          <div className={styles.taskList}>
            {upcomingDeadlines.map((task) => (
              <button
                type="button"
                key={task.id}
                className={styles.deadlineItem}
                onClick={() => openTask(task.id)}
              >
                <span className={styles.taskInformation}>
                  <strong>{task.title}</strong>
                  <span>{getProjectName(task.projectId)}</span>
                </span>

                <span className={styles.deadlineInformation}>
                  <span className={styles.statusBadge}>
                    {STATUS[task.status] || task.status}
                  </span>
                  <span>{formatDateTime(task.endAt)}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>My Projects</h2>
            <p>Track progress across your projects.</p>
          </div>
          <Link to="/projects" className={styles.textLink}>
            View all projects
          </Link>
        </div>

        {projectSummaries.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>No projects yet</h3>
            <p>Create a project to start organizing your tasks.</p>
            <Link to="/projects" className={styles.primaryButton}>
              Create Project
            </Link>
          </div>
        ) : (
          <div className={styles.projectGrid}>
            {projectSummaries.map((project) => (
              <button
                type="button"
                key={project.id}
                className={styles.projectCard}
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <span className={styles.projectName}>{project.name}</span>

                <span className={styles.projectDescription}>
                  {project.description || "No description provided."}
                </span>

                <span className={styles.projectStats}>
                  <span>{project.totalTasks} tasks</span>
                  <span>{project.completedTasks} completed</span>
                </span>

                <span className={styles.progressTrack}>
                  <span
                    className={styles.progressFill}
                    style={{ width: `${project.progress}%` }}
                  />
                </span>

                <span className={styles.progressFooter}>
                  <span>Project progress</span>
                  <strong>{project.progress}%</strong>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default Dashboard;
