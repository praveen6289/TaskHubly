import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext.js";
import styles from "./Sidebar.module.css";

import taskhublyLogo from "../../assets/branding/taskhubly-logo.png";
import taskhublyIcon from "../../assets/branding/taskhubly-icon.png";

const navigation = [
  { label: "Dashboard", path: "/app", icon: "\u25A6", end: true },
  { label: "Projects", path: "/projects", icon: "\u25A4" },
  { label: "My Tasks", path: "/tasks", icon: "\u2713" },
  { label: "Profile & Settings", path: "/settings", icon: "\u2699" },
];

function getInitials(name) {
  if (!name) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function LogoutIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 17l5-5-5-5" />
      <path d="M15 12H3" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </svg>
  );
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onNavigate,
  onToggle,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const isCollapsed = collapsed && !mobileOpen;

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error.message || "Unable to log out. Try again.");
    } finally {
      setLoggingOut(false);
    }
  }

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
          isCollapsed ? styles.collapsed : "",
          mobileOpen ? styles.mobileOpen : "",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label="Application sidebar"
      >
        <div className={styles.brandRow}>
          <img
            src={isCollapsed ? taskhublyIcon : taskhublyLogo}
            alt="TaskHubly"
            className={isCollapsed ? styles.brandIcon : styles.brandLogo}
          />

          <button
            type="button"
            className={styles.collapseButton}
            onClick={onToggle}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? "\u00BB" : "\u00AB"}
          </button>
        </div>

        <div className={styles.sectionLabel}>{!isCollapsed && "WORKSPACE"}</div>

        <nav className={styles.navigation} aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              title={isCollapsed ? item.label : undefined}
              onClick={onNavigate}
              className={({ isActive }) =>
                [styles.navLink, isActive ? styles.active : ""]
                  .filter(Boolean)
                  .join(" ")
              }
            >
              <span className={styles.navIcon} aria-hidden="true">
                {item.icon}
              </span>

              {!isCollapsed && (
                <span className={styles.navLabel}>{item.label}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.avatar} title={user?.name || "User"}>
            {getInitials(user?.name)}
          </div>

          {!isCollapsed && (
            <div className={styles.profileText}>
              <strong title={user?.name}>{user?.name || "User"}</strong>
              <span title={user?.email}>{user?.email}</span>
            </div>
          )}

          <button
            type="button"
            className={styles.logoutButton}
            onClick={handleLogout}
            disabled={loggingOut}
            title="Log out"
            aria-label="Log out"
          >
            {loggingOut ? (
              <span className={styles.logoutLoading}>...</span>
            ) : (
              <LogoutIcon />
            )}
          </button>
        </div>

        {logoutError && (
          <p className={styles.logoutError} role="alert">
            {logoutError}
          </p>
        )}
      </aside>
    </>
  );
}
