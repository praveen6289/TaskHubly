function TaskFilter({ currentFilter, setStatusFilter }) {
  return (
    <div>
      <button onClick={() => setStatusFilter("all")}>All</button>

      <button onClick={() => setStatusFilter("completed")}>Completed</button>

      <button onClick={() => setStatusFilter("pending")}>Pending</button>
    </div>
  );
}

export default TaskFilter;
