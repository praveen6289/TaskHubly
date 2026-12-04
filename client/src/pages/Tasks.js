import { useState, useEffect } from "react";
import CreateTask from "./CreateTask.js";
import TaskItem from "../components/TaskItem.js";
import { getTasks, updateTask, deleteTask } from "../services/taskService.js";

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [updateError, setUpdateError] = useState("");
  const [deletingTaskId, setDeletingTaskId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTasks() {
      try {
        const result = await getTasks(controller.signal);
        setTasks(result.data);
      } catch (error) {
        if (error.name !== "AbortError") {
          setFetchError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchTasks();

    return () => controller.abort();
  }, []);

  function handleTaskCreated(createdTask) {
    setTasks((previousTasks) => [...previousTasks, createdTask]);
  }

  async function handleToggleTask(task) {
    try {
      setUpdatingTaskId(task.id);
      setUpdateError("");

      const result = await updateTask(task.id, {
        completed: !task.completed,
      });

      setTasks((previousTasks) =>
        previousTasks.map((previousTask) =>
          previousTask.id === task.id ? result.data : previousTask,
        ),
      );
    } catch (error) {
      setUpdateError(error.message);
    } finally {
      setUpdatingTaskId(null);
    }
  }

  async function handleDeleteTask(taskId) {
    try {
      setDeletingTaskId(taskId);
      setDeleteError("");

      await deleteTask(taskId);

      setTasks((previousTasks) =>
        previousTasks.filter((task) => task.id !== taskId),
      );
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeletingTaskId(null);
    }
  }

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.completed).length;
  const pendingTasks = totalTasks - completedTasks;

  return (
    <main>
      <CreateTask onTaskCreated={handleTaskCreated} />

      {!loading && !fetchError ? (
        <section>
          <h2>Task Statistics</h2>
          <div className="task-statistics">
            <p>Total Tasks: {totalTasks}</p>
            <p>Completed: {completedTasks}</p>
            <p>Pending: {pendingTasks}</p>
          </div>
        </section>
      ) : null}

      <h1>My Tasks</h1>

      {loading ? <p>Loading tasks...</p> : null}
      {fetchError ? <p className="task-error">{fetchError}</p> : null}
      {updateError ? <p className="task-error">{updateError}</p> : null}
      {deleteError ? <p className="task-error">{deleteError}</p> : null}

      {!loading && !fetchError && tasks.length === 0 ? (
        <p>No tasks found. Create your first task!</p>
      ) : null}

      <ul className="task-list">
        {tasks.map((task) => (
          <TaskItem
            key={task.id}
            task={task}
            onToggle={handleToggleTask}
            onDelete={handleDeleteTask}
            deleting={deletingTaskId === task.id}
          />
        ))}
      </ul>
    </main>
  );
}

export default Tasks;
