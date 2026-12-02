import { LoaderCircle } from "lucide-react";

export function Button({ children, variant = "primary", className = "", busy = false, ...props }) {
  return (
    <button
      className={`button button-${variant} ${className}`}
      disabled={busy || props.disabled}
      {...props}
    >
      {busy && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
