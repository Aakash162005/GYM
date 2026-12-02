import { statusLabel } from "../../api/format.js";

export function StatusBadge({ status }) {
  const safeStatus = status || "unknown";
  return <span className={`status-badge status-${safeStatus}`}>{statusLabel(safeStatus)}</span>;
}
