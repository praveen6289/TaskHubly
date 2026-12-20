import styles from "./TaskFilters.module.css";

export default function TaskFilters({
  searchTerm,
  onSearchChange,
  selectedProject,
  onProjectChange,
  projects = [],
}) {
  return (
    <div className={styles.filters}>
      <div className={styles.search}>
        <label htmlFor="my-tasks-search">Search tasks</label>
        <input
          id="my-tasks-search"
          type="search"
          value={searchTerm}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by task title..."
        />
      </div>

      <div className={styles.project}>
        <label htmlFor="my-tasks-project">Project</label>
        <select
          id="my-tasks-project"
          value={selectedProject}
          onChange={(event) => onProjectChange(event.target.value)}
        >
          <option value="all">All Projects</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
