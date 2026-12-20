import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "./Header.module.css";

function getPageTitle(pathname) {
  if (pathname === "/app") return "Dashboard";
  if (pathname === "/projects") return "Projects";
  if (pathname.startsWith("/projects/")) return "Project Details";
  if (pathname === "/tasks") return "My Tasks";
  if (pathname.endsWith("/edit")) return "Edit Task";
  if (pathname.startsWith("/tasks/")) return "Task Details";
  return "TaskHubly";
}

export default function Header({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const pageTitle = getPageTitle(location.pathname);

  function handleSearch(event) {
    event.preventDefault();

    const query = search.trim();
    if (!query) return;

    navigate(`/tasks?search=${encodeURIComponent(query)}`);
    setSearch("");
  }

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button
          type="button"
          className={styles.menuButton}
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          ☰
        </button>

        <div className={styles.breadcrumb}>
          <span>Workspace</span>
          <span className={styles.separator}>/</span>
          <strong>{pageTitle}</strong>
        </div>
      </div>

      <form className={styles.searchForm} onSubmit={handleSearch} role="search">
        <span aria-hidden="true">⌕</span>
        <input
          aria-label="Search tasks"
          type="search"
          placeholder="Search tasks..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>
    </header>
  );
}
