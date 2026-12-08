import { useState } from "react";
import { Check, Mail, ShieldCheck, UserPlus, Users } from "lucide-react";
import { Options, SearchField, SelectFilter } from "../../components/Controls.jsx";
import { DataState } from "../../components/Feedback.jsx";
import { CardHeader, PageHeading, StatCard } from "../../components/Page.jsx";
import { roleLabels } from "../../constants/labels.js";
import { matchesQuery } from "../../utils/format.js";
import { UserFormModal } from "./UserFormModal.jsx";
import { UserTable } from "./UserTable.jsx";

export function UserAccessPage({ team, currentUserId }) {
  const { data: users, loading, error } = team;
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  // null = dialog closed, { user: null } = adding, { user } = editing
  const [editor, setEditor] = useState(null);
  const countWithStatus = (status) => users.filter((user) => user.status === status).length;
  const filtered = users.filter(
    (user) => matchesQuery(query, user.fullName, user.email) && (roleFilter === "ALL" || user.role === roleFilter),
  );

  return (
    <section className="content">
      <PageHeading
        className="access-heading"
        title="User Access"
        badge="Team & permissions"
        description="Manage team profiles, assign roles, and configure module access."
      />
      <div className="access-notice" role="note">
        <ShieldCheck size={17} />
        <span>Passwords are securely hashed. Users must have Active status and a password to sign in.</span>
      </div>
      <div className="production-summary access-summary">
        <StatCard icon={Users} label="Total team members" value={users.length} />
        <StatCard icon={Check} tone="completed-icon" label="Active" value={countWithStatus("ACTIVE")} />
        <StatCard icon={Mail} tone="planned-icon" label="Invited" value={countWithStatus("INVITED")} />
      </div>
      <section className="production-card access-card">
        <CardHeader title="Team members" description="Assign a role and customize access to each ERP module.">
          <button className="primary-button" type="button" onClick={() => setEditor({ user: null })}>
            <UserPlus size={16} /> Add team member
          </button>
        </CardHeader>
        <div className="access-toolbar">
          <SearchField
            label="Search team members"
            placeholder="Search name or email"
            value={query}
            onChange={setQuery}
          />
          <SelectFilter label="Filter by role" value={roleFilter} onChange={setRoleFilter}>
            <option value="ALL">All roles</option>
            <Options labels={roleLabels} />
          </SelectFilter>
        </div>
        <DataState
          loading={loading}
          loadingLabel="Loading team members…"
          error={error}
          errorTitle="Could not load user access"
          isEmpty={filtered.length === 0}
          empty={{
            icon: Users,
            title: users.length ? "No matching team members" : "No team members yet",
            message: users.length
              ? "Try another search or role filter."
              : "Add a team member to configure their role and module access.",
          }}
        >
          <UserTable
            users={filtered}
            currentUserId={currentUserId}
            onEdit={(user) => setEditor({ user })}
            onToggleStatus={team.toggleStatus}
            onDelete={team.remove}
          />
        </DataState>
      </section>

      {editor && (
        <UserFormModal
          user={editor.user}
          currentUserId={currentUserId}
          onSubmit={team.save}
          onClose={() => setEditor(null)}
        />
      )}
    </section>
  );
}
