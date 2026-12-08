import { authApi } from "../../api/index.js";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";

export function ChangePasswordModal({ onChanged, onClose }) {
  const { form, bind } = useForm({ currentPassword: "", newPassword: "", confirmation: "" });
  const { saving, error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      const { currentPassword, newPassword, confirmation } = form;
      if (newPassword !== confirmation) throw new Error("The new passwords do not match.");
      await authApi.changePassword({ currentPassword, newPassword });
      onChanged();
      onClose();
    });

  return (
    <Modal
      titleId="password-title"
      title="Change password"
      subtitle="Other devices signed in to your account will be signed out."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <label>
          Current password
          <input
            required
            type="password"
            autoComplete="current-password"
            maxLength="128"
            {...bind("currentPassword")}
          />
        </label>
        <label>
          New password (at least 12 characters)
          <input
            required
            type="password"
            autoComplete="new-password"
            minLength="12"
            maxLength="128"
            {...bind("newPassword")}
          />
        </label>
        <label>
          Confirm new password
          <input
            required
            type="password"
            autoComplete="new-password"
            minLength="12"
            maxLength="128"
            {...bind("confirmation")}
          />
        </label>
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Saving…" : "Change password"}
        </ModalActions>
      </form>
    </Modal>
  );
}
