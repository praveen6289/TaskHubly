
import { Link } from "react-router-dom";

const statusLabels = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

const nextActionLabels = {
  todo: "Start Task",
  in_progress: "Complete Task",
  done: null,
};

function TaskItem({
  task,
  projectName,
  onAdvance,
  onDelete,
  updating,
  deleting,
}) {
  return (
    <li className={`task-item status-${task.status}`}>
      <div className="task-card-top">
        <span className={`status-badge status-badge-${task.status}`}>
          {statusLabels[task.status] || task.status}
        </span>
      </div>

      <h4 className="task-card-title">{task.title}</h4>

      <p className="task-card-description">
        {task.description || "No description provided."}
      </p>

      <div className="task-card-project">
        <span>Project</span>
        <strong>{projectName || "Unassigned"}</strong>
      </div>

      <div className="task-card-actions">
        <Link className="details-link" to={`/tasks/${task.id}`}>
          View Details
        </Link>

        {nextActionLabels[task.status] && (
          <button
            className="primary-button"
            type="button"
            onClick={() => onAdvance(task)}
            disabled={updating || deleting}
          >
            {updating ? "Updating..." : nextActionLabels[task.status]}
          </button>
        )}

        <button
          className="delete-button"
          type="button"
          onClick={() => onDelete(task.id)}
          disabled={deleting || updating}
        >
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </li>
  );
}

export default TaskItem;
