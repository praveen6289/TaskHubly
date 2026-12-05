import styles from "./TextAreaField.module.css";

export default function TextAreaField({
  id,
  label,
  value,
  onChange,
  placeholder = "",
  required = false,
  error = "",
  disabled = false,
  rows = 4,
  maxLength,
}) {
  const errorId = `${id}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && <span className={styles.required}> *</span>}
      </label>

      <textarea
        id={id}
        name={id}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        rows={rows}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${styles.textarea} ${error ? styles.invalid : ""}`}
      />

      <div className={styles.footer}>
        {error ? (
          <span id={errorId} className={styles.error} role="alert">
            {error}
          </span>
        ) : (
          <span />
        )}

        {maxLength && (
          <span className={styles.counter}>
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
