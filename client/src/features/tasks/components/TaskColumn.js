import TaskCard from "./TaskCard.js";
import styles from "./TaskColumn.module.css";

const COLUMN_LABELS = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

export default function TaskColumn({
  status,
  tasks = [],
  projectNameById,
  selectedTaskId,
  updatingTaskId,
  deletingTaskId,
  now,
  onSelectTask,
  onAdvanceTask,
  onEditTask,
  onDeleteTask,
}) {
  const title = COLUMN_LABELS[status] || status;

  return (
    <section className={styles.column} aria-label={`${title} tasks`}>
      <header className={styles.header}>
        <h3>{title}</h3>
        <span>{tasks.length}</span>
      </header>

      <div className={styles.list}>
        {tasks.length === 0 ? (
          <div className={styles.empty}>
            <p>No tasks here yet</p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              projectName={projectNameById.get(task.projectId)}
              selected={selectedTaskId === task.id}
              updating={updatingTaskId === task.id}
              deleting={deletingTaskId === task.id}
              now={now}
              onSelect={onSelectTask}
              onAdvance={onAdvanceTask}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))
        )}
      </div>
    </section>
  );
}
