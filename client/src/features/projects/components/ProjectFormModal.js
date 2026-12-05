import { useEffect, useState } from "react";
import { createProject, updateProject } from "../../../services/api.js";
import Button from "../../../components/common/Button.js";
import FormField from "../../../components/forms/FormField.js";
import TextAreaField from "../../../components/forms/TextAreaField.js";
import styles from "./ProjectFormModal.module.css";

function normalizeName(value) {
  return value.trim().replace(/\s+/g, " ");
}

export default function ProjectFormModal({
  open,
  project = null,
  projects = [],
  onClose,
  onSaved,
}) {
  const editing = Boolean(project);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    if (!open) return;

    setName(project?.name || "");
    setDescription(project?.description || "");
    setErrors({});
    setRequestError("");
  }, [open, project]);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event) {
      if (event.key === "Escape" && !saving) onClose();
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open, saving, onClose]);

  if (!open) return null;

  function validate() {
    const nextErrors = {};
    const normalizedName = normalizeName(name);
    const normalizedDescription = description.trim();

    if (!normalizedName) {
      nextErrors.name = "Project name is required.";
    } else {
      const duplicate = projects.some((item) => {
        if (
          editing &&
          String(item._id || item.id) === String(project._id || project.id)
        ) {
          return false;
        }

        return (
          normalizeName(item.name).toLowerCase() ===
          normalizedName.toLowerCase()
        );
      });

      if (duplicate) {
        nextErrors.name = "A project with this name already exists.";
      }
    }

    if (
      normalizedDescription &&
      (normalizedDescription.length < 10 || normalizedDescription.length > 250)
    ) {
      nextErrors.description =
        "Description must contain between 10 and 250 characters.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setRequestError("");

    if (!validate()) return;

    const payload = {
      name: normalizeName(name),
      description: description.trim(),
    };

    try {
      setSaving(true);

      const savedProject = editing
        ? await updateProject(project._id || project.id, payload)
        : await createProject(payload);

      onSaved(savedProject);
      onClose();
    } catch (error) {
      setRequestError(error.message || "Unable to save project.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.overlay}>
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
      >
        <div className={styles.header}>
          <div>
            <h2 id="project-modal-title">
              {editing ? "Edit Project" : "Create Project"}
            </h2>
            <p>
              {editing
                ? "Update your project information."
                : "Add a project to organize your tasks."}
            </p>
          </div>

          <button
            type="button"
            className={styles.close}
            onClick={onClose}
            disabled={saving}
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.body}>
            <FormField
              id="project-name"
              label="Project name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter project name"
              required
              error={errors.name}
              disabled={saving}
            />

            <TextAreaField
              id="project-description"
              label="Description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe what this project is about"
              error={errors.description}
              disabled={saving}
              rows={4}
              maxLength={250}
            />

            {requestError && (
              <p className={styles.requestError} role="alert">
                {requestError}
              </p>
            )}
          </div>

          <div className={styles.footer}>
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editing
                  ? "Save Changes"
                  : "Create Project"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
