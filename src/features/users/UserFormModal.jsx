import { Options } from "../../components/Controls.jsx";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { defaultRolePermissions, userModules } from "../../constants/access.js";
import { roleLabels, userStatusLabels } from "../../constants/labels.js";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";

function initialValues(user) {
  return {
    fullName: user?.fullName ?? "",
    email: user?.email ?? "",
    role: user?.role ?? "STAFF",
    status: user?.status ?? "ACTIVE",
    password: "",
    passwordConfirm: "",
    permissions: { ...(user?.permissions ?? defaultRolePermissions.STAFF) },
  };
}

/** Add a team member, or edit `user` when given. */
export function UserFormModal({ user, currentUserId, onSubmit, onClose }) {
  const { form, setForm, setField, bind } = useForm(() => initialValues(user));
  const { saving, error, run } = useSubmit();

  const changeRole = (event) => {
    const role = event.target.value;
    setForm((current) => ({ ...current, role, permissions: { ...defaultRolePermissions[role] } }));
  };

  const submit = (event) =>
    run(event, async () => {
      if (form.password && form.password !== form.passwordConfirm) throw new Error("The passwords do not match.");
      const { passwordConfirm: _confirmation, ...input } = form;
      await onSubmit(input, user?.id);
      onClose();
    });

  return (
    <Modal
      titleId="user-modal-title"
      title={user ? "Edit team member" : "Add team member"}
      subtitle="Set an account profile and module permissions."
      className="user-access-modal"
      onClose={onClose}
    >
      <form className="modal-form user-form" onSubmit={submit}>
        <label>
          Full name
          <input required maxLength="120" {...bind("fullName")} />
        </label>
        <label>
          Email address
          <input required type="email" maxLength="254" {...bind("email")} />
        </label>
        {user?.id !== currentUserId && (
          <>
            <label>
              {user ? "Set or change password (optional)" : "Initial password"}
              <input
                required={!user}
                type="password"
                autoComplete="new-password"
                minLength="12"
                maxLength="128"
                {...bind("password")}
                placeholder={user ? "Leave blank to keep current password" : "At least 12 characters"}
              />
            </label>
            <label>
              Confirm password
              <input
                required={!user || Boolean(form.password)}
                type="password"
                autoComplete="new-password"
                minLength="12"
                maxLength="128"
                {...bind("passwordConfirm")}
              />
            </label>
          </>
        )}
        <div className="form-grid">
          <label>
            Role
            <select value={form.role} onChange={changeRole}>
              <Options labels={roleLabels} />
            </select>
          </label>
          <label>
            Status
            <select {...bind("status")}>
              <Options labels={userStatusLabels} />
            </select>
          </label>
        </div>
        <fieldset className="permission-fieldset">
          <legend>Module permissions</legend>
          <p>Role defaults are applied when you choose a role. Customize them below.</p>
          {userModules.map((module) => {
            const adminOnly = module.key === "USER_ACCESS" && form.role !== "ADMIN";
            return (
              <label className="permission-row" key={module.key}>
                <span>
                  <b>{module.label}</b>
                  <small>
                    {adminOnly
                      ? "Available to administrator accounts only"
                      : `Allow access to ${module.label.toLowerCase()} module`}
                  </small>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(form.permissions[module.key])}
                  disabled={adminOnly}
                  onChange={(event) =>
                    setField("permissions", { ...form.permissions, [module.key]: event.target.checked })
                  }
                />
              </label>
            );
          })}
        </fieldset>
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Saving…" : user ? "Save changes" : "Add team member"}
        </ModalActions>
      </form>
    </Modal>
  );
}
