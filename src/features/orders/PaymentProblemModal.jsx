import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { formatMoney, salesOrderNumber } from "../../utils/format.js";

const commonProblems = [
  ["Money not received", "We have not received your payment yet. Please send us a screenshot of your bank receipt."],
  ["Wrong amount", "The amount we received is different from your order total. Please contact us so we can fix it."],
  ["Payment failed", "Your payment did not go through. Please try to pay again."],
  [
    "Bank transfer not arrived",
    "Your bank transfer has not reached us. Please send us the receipt with the date, amount and transaction number. If money left your account, please also ask your bank.",
  ],
];

/** Tells the customer what went wrong. They read the message under My orders. */
export function PaymentProblemModal({ order, onSave, onClose }) {
  const { form, setForm, bind } = useForm({ message: order.paymentIssue || commonProblems[0][1] });
  const { saving, error, run } = useSubmit();

  const save = (message) => (event) =>
    run(event, async () => {
      await onSave(order.id, message);
      onClose();
    });

  return (
    <Modal
      titleId="payment-problem-title"
      title={`Payment problem ${salesOrderNumber(order.id)}`}
      subtitle={`${order.customer} · ${formatMoney(order.totalAmount)}`}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={save(form.message)}>
        <div className="quick-choices">
          {commonProblems.map(([label, message]) => (
            <button className="secondary-button" type="button" key={label} onClick={() => setForm({ message })}>
              {label}
            </button>
          ))}
        </div>
        <label>
          Message to the customer
          <textarea required maxLength="300" {...bind("message")} />
        </label>
        <p className="form-hint">
          {order.shopCustomerId
            ? "The customer sees this under My orders. No email is sent, so also call or message them."
            : "This order was not placed in the online shop, so contact the customer yourself."}
        </p>
        <FormError message={error} />
        {order.paymentIssue && (
          <button className="secondary-button" type="button" disabled={saving} onClick={save("")}>
            Problem solved, remove the message
          </button>
        )}
        <ModalActions onCancel={onClose} saving={saving}>
          Save message
        </ModalActions>
      </form>
    </Modal>
  );
}
