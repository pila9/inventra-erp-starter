import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { salesOrderNumber } from "../../utils/format.js";

/** Says no to a refund request, with a reason the customer reads. */
export function DeclineRefundModal({ order, onSave, onClose }) {
  const { form, bind } = useForm({ message: "" });
  const { saving, error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await onSave(order.id, form.message);
      onClose();
    });

  return (
    <Modal
      titleId="decline-refund-title"
      title={`Say no to refund ${salesOrderNumber(order.id)}`}
      subtitle={`${order.customer} wrote: ${order.refundRequest}`}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <label>
          Why not? (the customer sees this)
          <textarea
            required
            maxLength="300"
            placeholder="Example: we did not receive your payment"
            {...bind("message")}
          />
        </label>
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          Send answer
        </ModalActions>
      </form>
    </Modal>
  );
}
