import { useEffect, useMemo, useState } from "react";
import Modal from "../../../components/common/Modal.js";
import Button from "../../../components/common/Button.js";
import FormField from "../../../components/forms/FormField.js";
import TextAreaField from "../../../components/forms/TextAreaField.js";
import { createTask, updateTask } from "../../../services/api.js";
import styles from "./TaskForm.module.css";

function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function getTaskFromResponse(response) {
  return response?.data?.task ?? response?.data ?? response?.task ?? response;
}

export default function TaskForm({
  open,
  task = null,
  projects = [],
  initialProjectId = "",
  lockProject = false,
  onClose,
  onSaved,
}) {
  const isEditing = Boolean(task);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState(initialProjectId);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const projectOptions = useMemo(
    () => projects.filter((project) => project?.id),
    [projects],
  );

  useEffect(() => {
    if (!open) return;

    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setProjectId(task?.projectId ?? initialProjectId ?? "");
    setStartAt(toLocalDateTime(task?.startAt));
    setEndAt(toLocalDateTime(task?.endAt));
    setError("");
  }, [open, task, initialProjectId]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    const cleanTitle = title.trim();
    if (!cleanTitle) {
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

    const payload = {
      title: cleanTitle,
      description: description.trim(),
      projectId,
      startAt: startDate.toISOString(),
      endAt: endDate.toISOString(),
    };

    setSaving(true);

    try {
      const response = isEditing
        ? await updateTask(task.id, payload)
        : await createTask(payload);

      const savedTask = getTaskFromResponse(response);
      if (!savedTask?.id) {
        throw new Error("The server response did not contain the saved task.");
      }

      onSaved?.(savedTask);
      onClose?.();
    } catch (err) {
      setError(
        err.message || `Unable to ${isEditing ? "update" : "create"} task.`,
      );
    } finally {
      setSaving(false);
    }
  }

  const noProjects = !projectOptions.length;

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={isEditing ? "Edit Task" : "Create Task"}
      size="medium"
      pending={saving}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="task-form"
            loading={saving}
            disabled={saving || noProjects}
          >
            {isEditing ? "Save Changes" : "Create Task"}
          </Button>
        </>
      }
    >
      <form
        id="task-form"
        className={styles.form}
        onSubmit={handleSubmit}
        noValidate
      >
        <FormField
          id="task-title"
          label="Task title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="What needs to be done?"
          required
          disabled={saving}
        />

        <TextAreaField
          id="task-description"
          label="Description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add details about this task..."
          rows={3}
          disabled={saving}
        />

        <div className={styles.field}>
          <label htmlFor="task-project">
            Project <span aria-hidden="true">*</span>
          </label>
          <select
            id="task-project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            disabled={saving || lockProject}
            required
          >
            <option value="">Select a project</option>
            {projectOptions.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          {noProjects && (
            <p className={styles.hint}>
              Create a project before adding a task.
            </p>
          )}
        </div>

        <div className={styles.dateGrid}>
          <FormField
            id="task-start"
            label="Start date and time"
            type="datetime-local"
            value={startAt}
            onChange={(event) => setStartAt(event.target.value)}
            required
            disabled={saving}
          />
          <FormField
            id="task-end"
            label="End date and time"
            type="datetime-local"
            value={endAt}
            onChange={(event) => setEndAt(event.target.value)}
            min={startAt || undefined}
            required
            disabled={saving}
          />
        </div>

        {isEditing && (
          <p className={styles.editNote}>
            Task status is managed from the task board, not from this form.
          </p>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
