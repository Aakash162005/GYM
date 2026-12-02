export function Card({ children, className = "" }) {
  return <section className={`surface-card ${className}`}>{children}</section>;
}
