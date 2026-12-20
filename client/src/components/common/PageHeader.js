import styles from "./PageHeader.module.css";

export default function PageHeader({ title, description, action, children }) {
  return (
    <div className={styles.header}>
      <div className={styles.heading}>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
        {children}
      </div>

      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
