import { Options } from "../../components/Controls.jsx";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { supportCategoryLabels, supportPriorityLabels } from "../../constants/labels.js";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";

const blankTicket = {
  requester: "",
  email: "",
  phone: "",
  telegram: "",
  category: "GENERAL",
  priority: "NORMAL",
  subject: "",
  description: "",
};

export function NewTicketModal({ onSubmit, onClose }) {
  const { form, bind } = useForm(blankTicket);
  const { saving, error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await onSubmit(form);
      onClose();
    });

  return (
    <Modal
      titleId="support-create-title"
      title="Create support ticket"
      subtitle="Record a customer request for your team to follow up."
      className="support-modal"
      onClose={onClose}
    >
      <form className="modal-form support-form" onSubmit={submit}>
        <label>
          Requester name
          <input required maxLength="120" {...bind("requester")} />
        </label>
        <fieldset className="support-reach">
          <legend>How can we reach them? Fill in any one.</legend>
          <div className="form-grid">
            <label>
              Phone number
              <input type="tel" maxLength="30" placeholder="012 345 678" {...bind("phone")} />
            </label>
            <label>
              Telegram
              <input maxLength="60" placeholder="@username" {...bind("telegram")} />
            </label>
          </div>
          <label>
            Email (optional)
            <input type="email" maxLength="254" {...bind("email")} />
          </label>
        </fieldset>
        <div className="form-grid">
          <label>
            Category
            <select {...bind("category")}>
              <Options labels={supportCategoryLabels} />
            </select>
          </label>
          <label>
            Priority
            <select {...bind("priority")}>
              <Options labels={supportPriorityLabels} />
            </select>
          </label>
        </div>
        <label>
          Subject
          <input required maxLength="160" {...bind("subject")} />
        </label>
        <label>
          Describe the issue
          <textarea required maxLength="4000" rows="5" {...bind("description")} />
        </label>
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Creating…" : "Create ticket"}
        </ModalActions>
      </form>
    </Modal>
  );
}
