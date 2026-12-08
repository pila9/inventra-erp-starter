export function PriorityBadge({ priority, suffix = "" }) {
  const name = priority.toLowerCase();
  return (
    <span className={`support-priority ${name}`}>
      {name}
      {suffix}
    </span>
  );
}
