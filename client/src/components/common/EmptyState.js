import styles from "./EmptyState.module.css";

function EmptyState({ title, description, action, icon = "○" }) {
  return (
    <section className={styles.emptyState}>
      <div className={styles.icon} aria-hidden="true">
        {icon}
      </div>

      <h3>{title}</h3>

      {description && <p>{description}</p>}

      {action && <div className={styles.action}>{action}</div>}
    </section>
  );
}

export default EmptyState;
