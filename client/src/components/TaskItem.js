import { Link } from "react-router-dom";

function TaskItem({ task, onToggle, onDelete, deleting }) {
  return (
    <li className="task-item">
      <span className={task.completed ? "completed-task" : ""}>
        {task.title}
      </span>

      <Link to={`/tasks/${task.id}`}>View Details</Link>

      <button type="button" onClick={() => onToggle(task)}>
        {task.completed ? "Mark Pending" : "Complete"}
      </button>

      <button
        type="button"
        onClick={() => onDelete(task.id)}
        disabled={deleting}
      >
        {deleting ? "Deleting..." : "Delete"}
      </button>
    </li>
  );
}

export default TaskItem;
