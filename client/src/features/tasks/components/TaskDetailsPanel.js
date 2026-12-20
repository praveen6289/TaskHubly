import styles from "./TaskDetailsPanel.module.css";
import Button from "../../../components/common/Button.js";

function formatDateTime(value) {
  if (!value) return "Not scheduled";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getStatusLabel(status) {
  const labels = {
    todo: "To Do",
    in_progress: "In Progress",
    done: "Done",
  };

  return labels[status] || status;
}

export default function TaskDetailsPanel({
  task,
  projectName,
  onClose,
  onStart,
  onComplete,
  onEdit,
  onDelete,
  updating = false,
  deleting = false,
  now = Date.now(),
}) {
  if (!task) return null;

  const isDone = task.status === "done";
  const isInProgress = task.status === "in_progress";

  const deadline = task.endAt ? new Date(task.endAt).getTime() : null;

  const isOverdue =
    !isDone && deadline !== null && Number.isFinite(deadline) && deadline < now;

  return (
    <aside className={styles.panel} aria-labelledby="task-details-title">
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>TASK DETAILS</span>
          <h2 id="task-details-title">Task information</h2>
        </div>

        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Close task details"
        >
          ×
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.statusRow}>
          <span className={`${styles.status} ${styles[task.status] || ""}`}>
            {getStatusLabel(task.status)}
          </span>

          {isOverdue && <span className={styles.overdue}>Overdue</span>}
        </div>

        <section className={styles.section}>
          <h3 className={styles.taskTitle}>{task.title}</h3>
          <p className={styles.description}>
            {task.description?.trim() || "No description provided."}
          </p>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Project</h3>
          <p className={styles.value}>{projectName || "Unknown project"}</p>
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Schedule</h3>

          <div className={styles.scheduleItem}>
            <span className={styles.label}>Start date</span>
            <span className={styles.value}>{formatDateTime(task.startAt)}</span>
          </div>

          <div className={styles.scheduleItem}>
            <span className={styles.label}>End date</span>
            <span
              className={`${styles.value} ${
                isOverdue ? styles.overdueText : ""
              }`}
            >
              {formatDateTime(task.endAt)}
            </span>
          </div>
        </section>
      </div>

      <div className={styles.footer}>
        {!isDone && (
          <Button
            variant="primary"
            onClick={isInProgress ? onComplete : onStart}
            loading={updating}
            disabled={updating || deleting}
          >
            {isInProgress ? "Mark Complete" : "Start Task"}
          </Button>
        )}

        <Button
          variant="secondary"
          onClick={onEdit}
          disabled={updating || deleting}
        >
          {isOverdue ? "Reschedule" : "Edit"}
        </Button>

        <Button
          variant="danger"
          onClick={onDelete}
          disabled={updating || deleting}
          loading={deleting}
        >
          Delete
        </Button>
      </div>
    </aside>
  );
}
