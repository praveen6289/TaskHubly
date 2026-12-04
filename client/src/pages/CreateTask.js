import { useState } from "react";
import { createTask } from "../services/taskService.js";

function CreateTask({ onTaskCreated }) {
  const [newTask, setNewTask] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAddTask(event) {
    event.preventDefault();

    const trimmedTask = newTask.trim();

    if (!trimmedTask) {
      setError("Add a valid task");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await createTask(trimmedTask);

      onTaskCreated(result.data);
      setNewTask("");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="task-body">
      <h2 className="task-body-title">Task Manager</h2>

      <form onSubmit={handleAddTask}>
        <input
          type="text"
          placeholder="Enter a task"
          required
          value={newTask}
          className="task-input"
          onChange={(event) => setNewTask(event.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Adding..." : "Add Task"}
        </button>

        {error && <p className="task-error">*{error}</p>}
      </form>
    </section>
  );
}

export default CreateTask;
