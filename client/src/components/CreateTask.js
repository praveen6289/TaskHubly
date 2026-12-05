import { useEffect, useState } from "react";
import { createTask } from "../services/api.js";
import { getProjects } from "../services/api.js";
import styles from "./CreateTask.module.css";

console.log("CreateTask CSS module:", styles);

function CreateTask({
  onTaskCreated,
  initialProjectId = "",
  lockProject = false,
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState(initialProjectId);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProjects() {
      try {
        const response = await getProjects(controller.signal);
        setProjects(response.data);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load projects.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingProjects(false);
        }
      }
    }

    loadProjects();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    setProjectId(initialProjectId);
  }, [initialProjectId]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Task title is required.");
      return;
    }

    if (!projectId) {
      setError("Please select a project.");
      return;
    }

    if (!startAt || !endAt) {
      setError("Start date and end date are required.");
      return;
    }

    const startDate = new Date(startAt);
    const endDate = new Date(endAt);

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      setError("Please enter valid dates and times.");
      return;
    }

    if (endDate <= startDate) {
      setError("End date and time must be later than the start.");
      return;
    }

    setSaving(true);

    try {
      const response = await createTask({
        title: title.trim(),
        description: description.trim(),
        projectId,
        startAt: startDate.toISOString(),
        endAt: endDate.toISOString(),
      });

      onTaskCreated(response.data);

      setTitle("");
      setDescription("");
      setStartAt("");
      setEndAt("");

      if (!lockProject) {
        setProjectId("");
      }
    } catch (err) {
      setError(err.message || "Unable to create the task.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={styles.card}>
      <div className={styles.heading}>
        <h2>Create New Task</h2>
        <p>Add a scheduled task to your workspace.</p>
      </div>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor="task-title">Task Title *</label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs to be done?"
            maxLength={200}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="task-description">Description</label>
          <textarea
            id="task-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add details about this task..."
            rows={3}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="task-project">Project *</label>
          <select
            id="task-project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            disabled={loadingProjects || lockProject}
            required
          >
            <option value="">
              {loadingProjects ? "Loading projects..." : "Select a project"}
            </option>

            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>

          {!loadingProjects && projects.length === 0 && (
            <p className={styles.hint}>
              Create a project before adding a task.
            </p>
          )}
        </div>

        <div className={styles.dateGrid}>
          <div className={styles.field}>
            <label htmlFor="task-start">Start Date & Time *</label>
            <input
              id="task-start"
              type="datetime-local"
              value={startAt}
              onChange={(event) => setStartAt(event.target.value)}
              required
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="task-end">End Date & Time *</label>
            <input
              id="task-end"
              type="datetime-local"
              value={endAt}
              min={startAt || undefined}
              onChange={(event) => setEndAt(event.target.value)}
              required
            />
          </div>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        <div className={styles.actions}>
          <button
            type="submit"
            disabled={saving || loadingProjects || projects.length === 0}
          >
            {saving ? "Creating..." : "+ Create Task"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default CreateTask;
