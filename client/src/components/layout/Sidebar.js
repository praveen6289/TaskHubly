import { NavLink } from "react-router-dom";
import styles from "./Sidebar.module.css";

const navigation = [
  { label: "Dashboard", path: "/", icon: "▦", end: true },
  { label: "Projects", path: "/projects", icon: "▤" },
  { label: "My Tasks", path: "/tasks", icon: "✓" },
];

export default function Sidebar({
  collapsed,
  mobileOpen,
  onNavigate,
  onToggle,
}) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className={styles.backdrop}
          aria-label="Close navigation"
          onClick={onNavigate}
        />
      )}

      <aside
        className={[
          styles.sidebar,
          collapsed ? styles.collapsed : "",
          mobileOpen ? styles.mobileOpen : "",
        ].join(" ")}
      >
        <div className={styles.brandRow}>
          <div className={styles.brandMark}>T</div>
          {!collapsed && <span className={styles.brandName}>TaskHubly</span>}

          <button
            type="button"
            className={styles.collapseButton}
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? "»" : "«"}
          </button>
        </div>

        <div className={styles.sectionLabel}>{!collapsed && "WORKSPACE"}</div>

        <nav className={styles.navigation} aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              title={collapsed ? item.label : undefined}
              onClick={onNavigate}
              className={({ isActive }) =>
                `${styles.navLink} ${isActive ? styles.active : ""}`
              }
            >
              <span className={styles.navIcon} aria-hidden="true">
                {item.icon}
              </span>
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.avatar}>P</div>
          {!collapsed && (
            <div className={styles.profileText}>
              <strong>Personal Workspace</strong>
              <span>TaskHubly</span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
