import { AlertCircle, LoaderCircle } from "lucide-react";
import { Button } from "./Button.jsx";

export function AsyncState({ loading, error, empty, onRetry, children, emptyText = "Nothing to show yet." }) {
  if (loading) {
    return (
      <div className="state-box" role="status">
        <LoaderCircle className="animate-spin" size={20} aria-hidden="true" />
        <span>Loading…</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="state-box state-error" role="alert">
        <AlertCircle size={20} aria-hidden="true" />
        <span>{error}</span>
        {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
      </div>
    );
  }
  if (empty) return <div className="state-box">{emptyText}</div>;
  return children;
}
