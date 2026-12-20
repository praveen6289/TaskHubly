import { useEffect, useMemo, useState } from "react";
import {
  getTasks,
  getProjects,
  updateTask,
  deleteTask,
} from "../../../services/api.js";
import useClock from "../../../hooks/useClock.js";
import Button from "../../../components/common/Button.js";
import ConfirmDialog from "../../../components/common/ConfirmDialog.js";
import TaskForm from "../components/TaskForm.js";
import TaskBoard from "../components/TaskBoard.js";
import TaskFilters from "../components/TaskFilters.js";
import TaskDetailsPanel from "../components/TaskDetailsPanel.js";
import styles from "./MyTasksPage.module.css";

const NEXT_STATUS = {
  todo: "in_progress",
  in_progress: "done",
  done: null,
};

function getList(response) {
  return Array.isArray(response?.data)
    ? response.data
    : Array.isArray(response)
      ? response
      : [];
}

function getTask(response) {
  return response?.data?.task ?? response?.data ?? response?.task ?? response;
}

export default function MyTasksPage() {
  const now = useClock();

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProject, setSelectedProject] = useState("all");
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [deletingTaskId, setDeletingTaskId] = useState(null);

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

        setTasks(getList(taskResponse));
        setProjects(getList(projectResponse));
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load your tasks.");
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

  const projectNameById = useMemo(
    () => new Map(projects.map((project) => [project.id, project.name])),
    [projects],
  );

  const visibleTasks = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesProject =
        selectedProject === "all" || task.projectId === selectedProject;

      const matchesTitle =
        !normalizedSearch ||
        task.title?.toLowerCase().includes(normalizedSearch);

      return matchesProject && matchesTitle;
    });
  }, [tasks, searchTerm, selectedProject]);

  const counts = useMemo(
    () => ({
      total: visibleTasks.length,
      todo: visibleTasks.filter((task) => task.status === "todo").length,
      inProgress: visibleTasks.filter((task) => task.status === "in_progress")
        .length,
      done: visibleTasks.filter((task) => task.status === "done").length,
    }),
    [visibleTasks],
  );

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  );

  function handleCreate() {
    setEditingTask(null);
    setFormOpen(true);
  }

  function handleEdit(task) {
    setEditingTask(task);
    setFormOpen(true);
  }

  function handleFormClose() {
    setFormOpen(false);
    setEditingTask(null);
  }

  function handleTaskSaved(savedTask) {
    setTasks((current) => {
      const exists = current.some((task) => task.id === savedTask.id);

      return exists
        ? current.map((task) => (task.id === savedTask.id ? savedTask : task))
        : [savedTask, ...current];
    });

    setSelectedTaskId((current) =>
      current === savedTask.id ? savedTask.id : current,
    );

    setError("");
  }

  async function handleAdvanceTask(task) {
    const status = NEXT_STATUS[task.status];

    if (!status || updatingTaskId) return;

    setUpdatingTaskId(task.id);
    setError("");

    try {
      const response = await updateTask(task.id, { status });
      const updatedTask = getTask(response);

      if (!updatedTask?.id) {
        throw new Error("The server did not return the updated task.");
      }

      setTasks((current) =>
        current.map((item) => (item.id === task.id ? updatedTask : item)),
      );
    } catch (err) {
      setError(err.message || "Unable to update task status.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  function requestDelete(task) {
    setDeleteTarget(task);
  }

  async function confirmDelete() {
    if (!deleteTarget || deletingTaskId) return;

    const taskId = deleteTarget.id;

    setDeletingTaskId(taskId);
    setError("");

    try {
      await deleteTask(taskId);

      setTasks((current) => current.filter((task) => task.id !== taskId));

      setSelectedTaskId((current) => (current === taskId ? null : current));

      setDeleteTarget(null);
    } catch (err) {
      setError(err.message || "Unable to delete task.");
    } finally {
      setDeletingTaskId(null);
    }
  }

  if (loading) {
    return (
      <main className={`page-container ${styles.page}`}>
        <div className={styles.loading}>Loading your tasks...</div>
      </main>
    );
  }

  return (
    <main className={`page-container ${styles.page}`}>
      <header className={styles.pageHeader}>
        <div>
          <span className="page-eyebrow">WORKSPACE</span>
          <h1>My Tasks</h1>
          <p>Organize your work and keep track of your progress.</p>
        </div>

        <Button onClick={handleCreate} disabled={projects.length === 0}>
          + Create Task
        </Button>
      </header>

      {error && (
        <div className={styles.error} role="alert">
          {error}
        </div>
      )}

      <section className={styles.overview} aria-label="Task overview">
        <div className={styles.statCard}>
          <span>Total Tasks</span>
          <strong>{counts.total}</strong>
          <small>Matching tasks</small>
        </div>

        <div className={styles.statCard}>
          <span>To Do</span>
          <strong>{counts.todo}</strong>
          <small>Not started</small>
        </div>

        <div className={styles.statCard}>
          <span>In Progress</span>
          <strong>{counts.inProgress}</strong>
          <small>Currently active</small>
        </div>

        <div className={styles.statCard}>
          <span>Completed</span>
          <strong>{counts.done}</strong>
          <small>Successfully finished</small>
        </div>
      </section>

      <div
        className={`${styles.workspace} ${
          selectedTask ? styles.workspaceWithDetails : ""
        }`}
      >
        <section className={styles.boardSection}>
          <div className={styles.boardHeading}>
            <div>
              <h2>Task Board</h2>
              <p>Manage your tasks through each stage.</p>
            </div>

            <span>{visibleTasks.length} tasks</span>
          </div>

          <TaskFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            selectedProject={selectedProject}
            onProjectChange={setSelectedProject}
            projects={projects}
          />

          {visibleTasks.length === 0 ? (
            <div className={styles.empty}>
              <h3>
                {tasks.length === 0 ? "No tasks yet" : "No matching tasks"}
              </h3>

              <p>
                {tasks.length === 0
                  ? "Create your first task to start organizing your work."
                  : "Try changing your search or project filter."}
              </p>

              {tasks.length === 0 && (
                <Button onClick={handleCreate} disabled={projects.length === 0}>
                  Create your first task
                </Button>
              )}
            </div>
          ) : (
            <TaskBoard
              tasks={visibleTasks}
              projectNameById={projectNameById}
              selectedTaskId={selectedTaskId}
              updatingTaskId={updatingTaskId}
              deletingTaskId={deletingTaskId}
              now={now}
              onSelectTask={(task) => setSelectedTaskId(task.id)}
              onAdvanceTask={handleAdvanceTask}
              onEditTask={handleEdit}
              onDeleteTask={requestDelete}
            />
          )}
        </section>

        {selectedTask && (
          <TaskDetailsPanel
            task={selectedTask}
            projectName={projectNameById.get(selectedTask.projectId) || ""}
            onClose={() => setSelectedTaskId(null)}
            onStart={() => handleAdvanceTask(selectedTask)}
            onComplete={() => handleAdvanceTask(selectedTask)}
            onEdit={() => handleEdit(selectedTask)}
            onDelete={() => requestDelete(selectedTask)}
            updating={updatingTaskId === selectedTask.id}
            deleting={deletingTaskId === selectedTask.id}
            now={now}
          />
        )}
      </div>

      <TaskForm
        open={formOpen}
        task={editingTask}
        projects={projects}
        onClose={handleFormClose}
        onSaved={handleTaskSaved}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete task?"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Task"
        onCancel={() => {
          if (!deletingTaskId) {
            setDeleteTarget(null);
          }
        }}
        onConfirm={confirmDelete}
        pending={Boolean(deletingTaskId)}
      />
    </main>
  );
}
