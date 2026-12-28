import { Fragment, useState } from "react";
import { Boxes, ChevronDown, ChevronUp } from "lucide-react";
import { classNames } from "../components/classNames.js";
import { canAccess, modules } from "../config/modules.js";

export function Sidebar({ user, currentView, businessName, onNavigate }) {
  const allowed = modules.filter((module) => canAccess(user, module));

  const [chosen, setChosen] = useState({});

  function item({ view, label, icon: Icon, expanded, inside }, isSub = false, onPick) {
    // A parent is highlighted only while its sub-menu is hidden: otherwise the sub-item is.
    const active = expanded === undefined ? view === currentView : inside && !expanded;
    return (
      <button
        className={classNames("nav-item", isSub && "sub-item", active && "active")}
        key={view}
        type="button"
        aria-current={active ? "page" : undefined}
        title={label}
        onClick={() => {
          onPick?.();
          onNavigate(view);
        }}
      >
        <Icon size={isSub ? 16 : 19} strokeWidth={2.1} />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <aside className="sidebar">
      <a className="brand" href="/admin" aria-label="Inventra home">
        <span className="brand-mark">
          <Boxes size={21} />
        </span>
        <span className="brand-name">Inventra</span>
      </a>
      <nav className="navigation" aria-label="Main navigation">
        {allowed
          .filter((module) => !module.parent)
          .map((module) => {
            const children = allowed.filter((child) => child.parent === module.view);
            if (!children.length) return item(module);
            // The sub-menu follows the screen you are on, until the arrow button is used.
            const inside = currentView === module.view || children.some((child) => child.view === currentView);
            const open = chosen[module.view] ?? inside;
            const setOpen = (value) => setChosen((now) => ({ ...now, [module.view]: value }));
            const Arrow = open ? ChevronUp : ChevronDown;
            const toggleLabel = `${open ? "Hide" : "Show"} ${module.label} menu`;
            return (
              <Fragment key={module.view}>
                <div className="nav-row">
                  {item({ ...module, expanded: open, inside }, false, () => setOpen(true))}
                  <button
                    className="nav-toggle"
                    type="button"
                    aria-expanded={open}
                    aria-label={toggleLabel}
                    title={toggleLabel}
                    onClick={() => setOpen(!open)}
                  >
                    <Arrow size={16} />
                  </button>
                </div>
                {open && (
                  <div className="sub-navigation">
                    {[{ ...module, label: module.subLabel }, ...children].map((child) => item(child, true))}
                  </div>
                )}
              </Fragment>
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
        </div>
        <small className="version">INVENTRA ERP · STARTER</small>
      </div>
    </aside>
  );
}
