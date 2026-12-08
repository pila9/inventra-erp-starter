import { useState } from "react";
import { KeyRound, LogOut } from "lucide-react";
import { initials } from "../utils/format.js";

export function ProfileMenu({ user, onChangePassword, onLogout }) {
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  function toggle() {
    setOpen((current) => !current);
    setError("");
  }

  async function logout() {
    setLoggingOut(true);
    setError("");
    try {
      await onLogout();
    } catch (logoutError) {
      setError(logoutError.message);
      setLoggingOut(false);
    }
  }

  return (
    <div className="profile-menu-container">
      <button
        className="profile"
        type="button"
        aria-label="User profile"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <span>{initials(user.fullName)}</span>
      </button>
      {open && (
        <div className="profile-menu" role="menu">
          <div className="profile-menu-identity">
            <b>{user.fullName}</b>
            <small>{user.email}</small>
            <span>{user.role.charAt(0) + user.role.slice(1).toLowerCase()}</span>
          </div>
          {error && (
            <p className="profile-menu-error" role="alert">
              {error}
            </p>
          )}
          <button
            type="button"
            role="menuitem"
            className="profile-action"
            onClick={() => {
              setOpen(false);
              onChangePassword();
            }}
          >
            <KeyRound size={16} />
            Change password
          </button>
          <button type="button" role="menuitem" className="profile-logout" onClick={logout} disabled={loggingOut}>
            <LogOut size={16} />
            {loggingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}
