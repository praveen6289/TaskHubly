import styles from "./TaskCard.module.css";

const STATUS_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

function formatDeadline(value) {
  if (!value) return "No deadline";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid deadline";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function TaskCard({
  task,
  projectName,
  selected = false,
  updating = false,
  deleting = false,
  now = Date.now(),
  onSelect,
  onAdvance,
  onEdit,
  onDelete,
}) {
  const isDone = task.status === "done";
  const deadline = task.endAt ? new Date(task.endAt).getTime() : null;

  const isOverdue =
    !isDone && deadline !== null && Number.isFinite(deadline) && deadline < now;

  const nextAction = task.status === "todo" ? "Start Task" : "Mark Complete";

  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect?.(task);
    }
  }

  return (
    <article
      className={`${styles.card} ${selected ? styles.selected : ""}`}
      role="button"
      tabIndex={0}
      aria-label={`View task: ${task.title}`}
      aria-pressed={selected}
      onClick={() => onSelect?.(task)}
      onKeyDown={handleKeyDown}
    >
      <div className={styles.topRow}>
        <span className={`${styles.status} ${styles[task.status] || ""}`}>
          {STATUS_LABELS[task.status] || task.status}
        </span>

        {isOverdue && <span className={styles.overdue}>Overdue</span>}
      </div>

      <h4 className={styles.title}>{task.title}</h4>

      <p className={styles.description}>
        {task.description || "No description provided."}
      </p>

      <div className={styles.project}>
        <span>Project</span>
        <strong>{projectName || "Unknown project"}</strong>
      </div>

      <div
        className={`${styles.deadline} ${
          isOverdue ? styles.deadlineOverdue : ""
        }`}
      >
        <span aria-hidden="true">◷</span>
        <span>{formatDeadline(task.endAt)}</span>
      </div>

      <div className={styles.actions}>
        {!isDone && (
          <button
            type="button"
            className={styles.primaryAction}
            disabled={updating || deleting}
            onClick={(event) => {
              event.stopPropagation();
              onAdvance?.(task);
            }}
          >
            {updating ? "Updating..." : nextAction}
          </button>
        )}

        <button
          type="button"
          className={styles.secondaryAction}
          disabled={updating || deleting}
          onClick={(event) => {
            event.stopPropagation();
            onEdit?.(task);
          }}
        >
          Edit
        </button>

        <button
          type="button"
          className={styles.deleteAction}
          disabled={updating || deleting}
          onClick={(event) => {
            event.stopPropagation();
            onDelete?.(task);
          }}
        >
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </article>
  );
}
