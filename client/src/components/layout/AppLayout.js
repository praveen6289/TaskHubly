import { useState } from "react";
import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar.js";
import Header from "./Header.js";
import { ToastProvider } from "../feedback/ToastProvider.js";

import styles from "./AppLayout.module.css";

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  function closeMobileNavigation() {
    setMobileOpen(false);
  }

  return (
    <ToastProvider>
      <div
        className={`${styles.app} ${collapsed ? styles.sidebarCollapsed : ""}`}
      >
        <Sidebar
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onNavigate={closeMobileNavigation}
          onToggle={() => setCollapsed((current) => !current)}
        />

        <div className={styles.main}>
          <Header onMenuClick={() => setMobileOpen(true)} />

          <main className={styles.content}>
            <Outlet />
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
