import { classNames } from "./classNames.js";

export function PageHeading({ title, badge, description, className }) {
  return (
    <div className={classNames("page-heading", className)}>
      <div className="title-line">
        <h1>{title}</h1>
        {badge && <span className="inventory-count">{badge}</span>}
      </div>
      <p>{description}</p>
    </div>
  );
}

export function CardHeader({ title, description, children }) {
  return (
    <div className="production-card-header">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {children}
    </div>
  );
}

/** @param tone "planned-icon" | "completed-icon" | undefined */
export function StatCard({ icon: Icon, tone, label, value }) {
  return (
    <article className="production-stat">
      <span className={classNames("production-stat-icon", tone)}>
        <Icon size={19} />
      </span>
      <div>
        <small>{label}</small>
        <b>{value}</b>
      </div>
    </article>
  );
}
