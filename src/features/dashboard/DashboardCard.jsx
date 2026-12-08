import { ArrowRight } from "lucide-react";
import { classNames } from "../../components/classNames.js";
import { CardHeader } from "../../components/Page.jsx";

export function DashboardCard({ className, title, description, linkLabel, onLink, children }) {
  return (
    <section className={classNames("production-card", className)}>
      <CardHeader title={title} description={description}>
        {onLink && (
          <button className="text-link-button" type="button" onClick={onLink}>
            {linkLabel} <ArrowRight size={14} />
          </button>
        )}
      </CardHeader>
      {children}
    </section>
  );
}

export function DashboardEmpty({ title, message }) {
  return (
    <div className="empty-state dashboard-small-empty">
      <b>{title}</b>
      <p>{message}</p>
    </div>
  );
}
