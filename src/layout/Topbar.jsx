import { Bell, Mail } from "lucide-react";
import { ProfileMenu } from "./ProfileMenu.jsx";

export function Topbar({ user, currentView, onLogout }) {
  return (
    <header className="topbar">
      <div className="breadcrumbs">
        Workspace <span>/</span> <b>{currentView}</b>
      </div>
      <div className="topbar-actions">
        <button className="icon-button" aria-label="Messages" type="button">
          <Mail size={19} />
        </button>
        <button className="icon-button notification-button" aria-label="Notifications" type="button">
          <Bell size={19} />
          <span />
        </button>
        <span className="topbar-divider" />
        <ProfileMenu user={user} onLogout={onLogout} />
      </div>
    </header>
  );
}
