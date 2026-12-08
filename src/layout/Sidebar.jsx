import { Boxes, ChevronDown } from "lucide-react";
import { classNames } from "../components/classNames.js";
import { canAccess, modules } from "../config/modules.js";

export function Sidebar({ user, currentView, businessName, onNavigate }) {
  return (
    <aside className="sidebar">
      <a className="brand" href="/" aria-label="Inventra home">
        <span className="brand-mark">
          <Boxes size={21} />
        </span>
        <span className="brand-name">Inventra</span>
      </a>
      <nav className="navigation" aria-label="Main navigation">
        {modules
          .filter((module) => canAccess(user, module))
          .map(({ view, icon: Icon }) => {
            const active = view === currentView;
            return (
              <button
                className={classNames("nav-item", active && "active")}
                key={view}
                type="button"
                aria-current={active ? "page" : undefined}
                title={view}
                onClick={() => onNavigate(view)}
              >
                <Icon size={19} strokeWidth={2.1} />
                <span>{view}</span>
              </button>
            );
          })}
      </nav>
      <div className="sidebar-footer">
        <div className="workspace-card">
          <span className="workspace-icon">
            <Boxes size={15} />
          </span>
          <span>
            <b>{businessName}</b>
            <small>Business workspace</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <small className="version">INVENTRA ERP · STARTER</small>
      </div>
    </aside>
  );
}
