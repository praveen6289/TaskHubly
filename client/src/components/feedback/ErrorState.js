import Button from "../common/Button.js";
import styles from "./ErrorState.module.css";

export default function ErrorState({
  title = "Something went wrong",
  message = "We couldn't load this information. Please try again.",
  onRetry,
}) {
  return (
    <section className={styles.container} role="alert">
      <div className={styles.icon} aria-hidden="true">
        !
      </div>

      <h2>{title}</h2>
      <p>{message}</p>

      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </section>
  );
}
