import formStyles from "./ProductFormEditor.module.css";
import styles from "./SettingsForm.module.css";

export function Field({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  multiline,
  ...rest
}) {
  const Input = multiline ? "textarea" : "input";
  const note = error || hint;
  return (
    <div className={formStyles.field}>
      <label htmlFor={`settings-${id}`} className={formStyles.label}>
        {label}
      </label>
      <Input
        id={`settings-${id}`}
        className={multiline ? formStyles.textarea : formStyles.input}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={note ? `settings-${id}-note` : undefined}
        {...rest}
      />
      {note ? (
        <span
          id={`settings-${id}-note`}
          className={error ? formStyles.fieldError : formStyles.helperText}
        >
          {note}
        </span>
      ) : null}
    </div>
  );
}

export function Section({ title, hint, action, children }) {
  return (
    <section className={styles.section} aria-label={title}>
      <div className={formStyles.sectionHeader}>
        <div>
          <h2 className={styles.sectionTitle}>{title}</h2>
          {hint ? <p className={formStyles.helperText}>{hint}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
