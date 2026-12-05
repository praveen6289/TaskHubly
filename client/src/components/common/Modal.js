import { useEffect } from "react";
import styles from "./Modal.module.css";

function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = "medium",
  pending = false,
}) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === "Escape" && !pending) {
        onClose?.();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, pending]);

  if (!isOpen) return null;

  return (
    <div className={styles.overlay}>
      <section
        className={`${styles.modal} ${styles[size] || styles.medium}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="taskhubly-modal-title"
      >
        <header className={styles.header}>
          <h2 id="taskhubly-modal-title">{title}</h2>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            disabled={pending}
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>

        <div className={styles.body}>{children}</div>

        {footer && <footer className={styles.footer}>{footer}</footer>}
      </section>
    </div>
  );
}

export default Modal;
