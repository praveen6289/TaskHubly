import styles from "./FormField.module.css";

export default function FormField({
  id,
  label,
  value,
  onChange,
  placeholder = "",
  type = "text",
  required = false,
  error = "",
  disabled = false,
  name,
  min,
  max,
  step,
  autoComplete,
}) {
  const errorId = `${id}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && <span className={styles.required}> *</span>}
      </label>

      <input
        id={id}
        name={name || id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${styles.input} ${error ? styles.invalid : ""}`}
      />

      {error && (
        <span id={errorId} className={styles.error} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
