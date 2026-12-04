import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getTaskById } from "../services/taskService.js";

function TaskDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");
    setTask(null);

    async function fetchTaskDetails() {
      try {
        const result = await getTaskById(id, controller.signal);

        setTask(result.data);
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

    fetchTaskDetails();

    return () => controller.abort();
  }, [id]);

  return (
    <main>
      {loading ? (
        <p>Loading task...</p>
      ) : error ? (
        <p className="task-error">{error}</p>
      ) : task ? (
        <>
          <h1>Task Details</h1>
          <p>Task ID: {id}</p>
          <p>Title: {task.title}</p>
          <p>Status: {task.completed ? "Completed" : "Pending"}</p>
          <button type="button" onClick={() => navigate(`/tasks/${id}/edit`)}>
            Edit Task
          </button>
        </>
      ) : null}
    </main>
  );
}

export default TaskDetails;
