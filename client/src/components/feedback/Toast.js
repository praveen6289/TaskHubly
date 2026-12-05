import { useEffect } from "react";
import styles from "./Toast.module.css";

function Toast({ message, type = "success", onDismiss, duration = 3000 }) {
  useEffect(() => {
    if (!message || type === "error" || duration <= 0) return;

    const timer = setTimeout(() => onDismiss?.(), duration);
    return () => clearTimeout(timer);
  }, [message, type, duration, onDismiss]);

  if (!message) return null;

  return (
    <div
      className={`${styles.toast} ${styles[type] || styles.success}`}
      role={type === "error" ? "alert" : "status"}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}

export default Toast;
