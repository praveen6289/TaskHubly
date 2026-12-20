import styles from "./Button.module.css";

function Button({
  children,
  variant = "primary",
  type = "button",
  loading = false,
  disabled = false,
  onClick,
  className = "",
  ...props
}) {
  return (
    <button
      type={type}
      className={`${styles.button} ${styles[variant] || styles.primary} ${className}`}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {loading ? "Please wait..." : children}
    </button>
  );
}

export default Button;
