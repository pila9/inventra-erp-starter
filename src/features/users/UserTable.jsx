import { Pencil, Trash2 } from "lucide-react";
import { userModules } from "../../constants/access.js";
import { roleLabels, userStatusLabels } from "../../constants/labels.js";
import { initials } from "../../utils/format.js";

export function UserTable({ users, currentUserId, onEdit, onToggleStatus, onDelete }) {
  return (
    <div className="production-table-wrap">
      <table className="stack-table production-table user-table">
        <thead>
          <tr>
            <th>TEAM MEMBER</th>
            <th>ROLE</th>
            <th>MODULE ACCESS</th>
            <th>STATUS</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const enabled = userModules.filter((module) => user.permissions[module.key]);
            return (
              <tr key={user.id}>
                <td>
                  <div className="user-identity">
                    <span className="user-avatar">{initials(user.fullName)}</span>
                    <span>
                      <b>{user.fullName}</b>
                      <small>{user.email}</small>
                      {user.isDemo && <small>Demo account · locked</small>}
                    </span>
                  </div>
                </td>
                <td data-label="Role">
                  <span className={`role-badge ${user.role.toLowerCase()}`}>{roleLabels[user.role]}</span>
                </td>
                <td data-label="Module access">
                  <div className="module-chips">
                    {enabled.length ? (
                      enabled.map((module) => <span key={module.key}>{module.label}</span>)
                    ) : (
                      <small>No modules assigned</small>
                    )}
                  </div>
                </td>
                <td data-label="Status">
                  <span className={`user-status ${user.status.toLowerCase()}`}>
                    <i />
                    {userStatusLabels[user.status]}
                  </span>
                </td>
                <td data-label="Action">
                  <div className="user-actions" title={user.isDemo ? "Shared demo account, locked" : undefined}>
                    <button
                      className="user-action-button"
                      type="button"
                      onClick={() => onEdit(user)}
                      disabled={user.isDemo}
                    >
                      <Pencil size={14} /> Edit
                    </button>
                    <button
                      className="user-action-button"
                      type="button"
                      onClick={() => onToggleStatus(user)}
                      disabled={user.isDemo}
                    >
                      {user.status === "DISABLED" ? "Enable" : "Disable"}
                    </button>
                    <button
                      className="user-remove-button"
                      type="button"
                      aria-label={`Remove ${user.fullName}`}
                      onClick={() => onDelete(user)}
                      disabled={user.id === currentUserId || user.isDemo}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
