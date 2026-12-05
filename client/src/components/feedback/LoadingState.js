import styles from "./LoadingState.module.css";

export default function LoadingState({ message = "Loading...", rows = 3 }) {
  return (
    <div className={styles.container} role="status" aria-label={message}>
      <span className={styles.spinner} aria-hidden="true" />

      <span className={styles.message}>{message}</span>

      <div className={styles.skeletons} aria-hidden="true">
        {Array.from({ length: rows }, (_, index) => (
          <div className={styles.skeleton} key={index} />
        ))}
      </div>
    </div>
  );
}
