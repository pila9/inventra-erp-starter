import { ArrowRight } from "lucide-react";
import { classNames } from "../../components/classNames.js";

/** Headline number that links to its module. Shows "—" when the user has no access. */
export function StatTile({ allowed, onClick, icon: Icon, tone, label, value, detail, deniedDetail }) {
  return (
    <button className="dashboard-stat" type="button" onClick={onClick} disabled={!allowed}>
      <span className={classNames("production-stat-icon", tone)}>
        <Icon size={19} />
      </span>
      <span>
        <small>{label}</small>
        <b>{allowed ? value : "—"}</b>
        <em>{allowed ? detail : deniedDetail}</em>
      </span>
      {allowed && <ArrowRight size={15} />}
    </button>
  );
}
