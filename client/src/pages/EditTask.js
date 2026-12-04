import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getTaskById, updateTask } from "../services/taskService.js";

function EditTask() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTask() {
      try {
        setLoading(true);
        setError("");

        const result = await getTaskById(id, controller.signal);

        setTitle(result.data.title);
      } catch (error) {
        if (error.name !== "AbortError") {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchTask();

    return () => controller.abort();
  }, [id]);

  async function handleUpdateTask(event) {
    event.preventDefault();

    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setError("Task title cannot be empty");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await updateTask(id, {
        title: trimmedTitle,
      });

      navigate(`/tasks/${id}`);
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main>
      <h1>Edit Task</h1>

      {loading ? (
        <p>Loading task...</p>
      ) : error && !title ? (
        <p className="task-error">{error}</p>
      ) : (
        <form onSubmit={handleUpdateTask}>
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Enter task title"
            required
          />

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>

          <button type="button" onClick={() => navigate(`/tasks/${id}`)}>
            Cancel
          </button>

          {error ? <p className="task-error">{error}</p> : null}
        </form>
      )}
    </main>
  );
}

export default EditTask;
