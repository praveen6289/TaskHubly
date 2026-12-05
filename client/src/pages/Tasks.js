import { useEffect, useMemo, useState } from "react";
import CreateTask from "../components/CreateTask.js";
import TaskItem from "../components/TaskItem.js";
import {
  deleteTask,
  getTasks,
  updateTask,
  getProjects,
} from "../services/api.js";

const NEXT_STATUS = {
  todo: "in_progress",
  in_progress: "done",
  done: null,
};

const COLUMNS = [
  { title: "To Do", status: "todo" },
  { title: "In Progress", status: "in_progress" },
  { title: "Done", status: "done" },
];

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [deletingTaskId, setDeletingTaskId] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProject, setSelectedProject] = useState("all");

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      try {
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
          setError(err.message || "Unable to load tasks.");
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

  function handleTaskCreated(task) {
    setTasks((currentTasks) => [task, ...currentTasks]);
  }

  async function handleAdvanceTask(task) {
    const status = NEXT_STATUS[task.status];

    if (!status) return;

    setUpdatingTaskId(task.id);
    setError("");

    try {
      const response = await updateTask(task.id, { status });

      setTasks((currentTasks) =>
        currentTasks.map((currentTask) =>
          currentTask.id === task.id ? response.data : currentTask,
        ),
      );
    } catch (err) {
      setError(err.message || "Unable to update task status.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function handleDeleteTask(taskId) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"? This action cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingTaskId(taskId);
    setError("");

    try {
      await deleteTask(taskId);

      setTasks((currentTasks) =>
        currentTasks.filter((item) => item.id !== taskId),
      );
    } catch (err) {
      setError(err.message || "Unable to delete task.");
    } finally {
      setDeletingTaskId(null);
    }
  }

  const projectNameById = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );

  const visibleTasks = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return tasks
      .filter((task) => {
        const matchesProject =
          selectedProject === "all" || task.projectId === selectedProject;

        const matchesTitle =
          !normalizedSearch ||
          task.title?.toLowerCase().includes(normalizedSearch);

        return matchesProject && matchesTitle;
      })
      .sort((a, b) => {
        const dateA = a.endAt ? new Date(a.endAt).getTime() : Infinity;
        const dateB = b.endAt ? new Date(b.endAt).getTime() : Infinity;

        return dateA - dateB;
      });
  }, [tasks, selectedProject, searchTerm]);

  const taskCounts = useMemo(
    () => ({
      total: visibleTasks.length,
      todo: visibleTasks.filter((task) => task.status === "todo").length,
      inProgress: visibleTasks.filter((task) => task.status === "in_progress")
        .length,
      done: visibleTasks.filter((task) => task.status === "done").length,
    }),
    [visibleTasks],
  );

  if (loading) {
    return (
      <main className="page-container">
        <div className="loading-state">Loading your tasks...</div>
      </main>
    );
  }

  return (
    <main className="page-container">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">WORKSPACE</span>
          <h1>My Tasks</h1>
          <p>Organize your work and keep track of your progress.</p>
        </div>
      </header>

      <CreateTask onTaskCreated={handleTaskCreated} />

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      <section className="task-overview">
        <div className="section-heading">
          <div>
            <h2>Task Overview</h2>
            <p>Counts reflect the currently filtered tasks.</p>
          </div>
        </div>

        <div className="task-statistics">
          <div className="stat-card">
            <span className="stat-label">Total Tasks</span>
            <strong>{taskCounts.total}</strong>
            <span className="stat-indicator">Matching tasks</span>
          </div>

          <div className="stat-card stat-todo">
            <span className="stat-label">To Do</span>
            <strong>{taskCounts.todo}</strong>
            <span className="stat-indicator">Not started</span>
          </div>

          <div className="stat-card stat-progress">
            <span className="stat-label">In Progress</span>
            <strong>{taskCounts.inProgress}</strong>
            <span className="stat-indicator">Currently active</span>
          </div>

          <div className="stat-card stat-done">
            <span className="stat-label">Completed</span>
            <strong>{taskCounts.done}</strong>
            <span className="stat-indicator">Successfully finished</span>
          </div>
        </div>
      </section>

      <section className="task-board-section">
        <div className="section-heading">
          <div>
            <h2>Task Board</h2>
            <p>Manage your tasks through each stage.</p>
          </div>
          <span className="task-count">{visibleTasks.length} tasks</span>
        </div>

        <div className="task-filters">
          <div className="task-search">
            <label htmlFor="task-search">Search tasks</label>
            <input
              id="task-search"
              type="search"
              placeholder="Search by task title..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="task-project-filter">
            <label htmlFor="task-project-filter">Project</label>
            <select
              id="task-project-filter"
              value={selectedProject}
              onChange={(event) => setSelectedProject(event.target.value)}
            >
              <option value="all">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="task-board">
          {COLUMNS.map((column) => {
            const columnTasks = visibleTasks.filter(
              (task) => task.status === column.status,
            );

            return (
              <div
                className={`task-column column-${column.status}`}
                key={column.status}
              >
                <div className="column-header">
                  <h3>{column.title}</h3>
                  <span>{columnTasks.length}</span>
                </div>

                {columnTasks.length === 0 ? (
                  <div className="empty-column">
                    <p>
                      {visibleTasks.length === 0
                        ? "No matching tasks"
                        : "No tasks here yet"}
                    </p>
                  </div>
                ) : (
                  <ul className="task-list">
                    {columnTasks.map((task) => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        projectName={projectNameById.get(task.projectId)}
                        onAdvance={handleAdvanceTask}
                        onDelete={handleDeleteTask}
                        updating={updatingTaskId === task.id}
                        deleting={deletingTaskId === task.id}
                      />
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}

export default Tasks;
