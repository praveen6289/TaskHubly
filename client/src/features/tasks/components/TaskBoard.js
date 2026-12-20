import TaskColumn from "./TaskColumn.js";
import styles from "./TaskBoard.module.css";

const STATUSES = ["todo", "in_progress", "done"];

export default function TaskBoard({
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
  return (
    <div className={styles.board} aria-label="Task board">
      {STATUSES.map((status) => {
        const columnTasks = tasks
          .filter((task) => task.status === status)
          .sort((a, b) => {
            const dateA = a.endAt ? new Date(a.endAt).getTime() : Infinity;
            const dateB = b.endAt ? new Date(b.endAt).getTime() : Infinity;

            return dateA - dateB;
          });

        return (
          <TaskColumn
            key={status}
            status={status}
            tasks={columnTasks}
            projectNameById={projectNameById}
            selectedTaskId={selectedTaskId}
            updatingTaskId={updatingTaskId}
            deletingTaskId={deletingTaskId}
            now={now}
            onSelectTask={onSelectTask}
            onAdvanceTask={onAdvanceTask}
            onEditTask={onEditTask}
            onDeleteTask={onDeleteTask}
          />
        );
      })}
    </div>
  );
}
