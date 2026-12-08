import { ProfileMenu } from "./ProfileMenu.jsx";

export function Topbar({ user, title, onChangePassword, onLogout }) {
  return (
    <header className="topbar">
      <div className="breadcrumbs">
        Workspace <span>/</span> <b>{title}</b>
      </div>
      <div className="topbar-actions">
        <ProfileMenu user={user} onChangePassword={onChangePassword} onLogout={onLogout} />
      </div>
    </header>
  );
}
