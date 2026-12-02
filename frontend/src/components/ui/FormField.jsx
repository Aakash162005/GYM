export function FormField({ label, hint, error, className = "", as: Component = "input", ...props }) {
  const id = props.id || props.name;
  return (
    <div className={`form-field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Component
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
      />
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
      {!error && hint && <span className="field-hint" id={`${id}-hint`}>{hint}</span>}
    </div>
  );
}
