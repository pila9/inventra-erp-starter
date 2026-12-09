import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { formatMoney, salesOrderNumber } from "../../utils/format.js";

const commonReasons = [
  ["Customer asked", "You asked us for a refund."],
  ["Out of stock", "Sorry, the product is out of stock."],
  ["Damaged or wrong item", "Sorry, there was a problem with the item you received."],
  ["Other problem", "Sorry, there was a problem with your order. Please contact us if you have a question."],
];

/** Records money that staff have already sent back from their bank app. */
export function RefundModal({ order, onSave, onRemove, onClose }) {
  const { form, setForm, bind } = useForm({
    amount: String(order.refundedAt ? order.refundAmount : order.totalAmount),
    note: order.refundNote || "",
    cancelOrder: false,
    restock: false,
  });
  const { saving, error, run } = useSubmit();

  const submit = (action) => (event) =>
    run(event, async () => {
      await action();
      onClose();
    });

  const checkbox = (field, label) => (
    <label className="check-choice">
      <input
        type="checkbox"
        checked={form[field]}
        onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.checked }))}
      />
      {label}
    </label>
  );

  return (
    <Modal
      titleId="refund-title"
      title={`Refund ${salesOrderNumber(order.id)}`}
      subtitle={`${order.customer} · order total ${formatMoney(order.totalAmount)}`}
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit(() => onSave(order.id, { ...form, amount: Number(form.amount) }))}>
        <p className="form-warning">
          Send the money back in your bank app first. This only records it; no money moves from here.
        </p>
        <label>
          Amount sent back
          <input required type="number" min="0.01" step="0.01" max={order.totalAmount} {...bind("amount")} />
        </label>
        <div className="quick-choices">
          {commonReasons.map(([label, note]) => (
            <button
              className="secondary-button"
              type="button"
              key={label}
              onClick={() => setForm((current) => ({ ...current, note }))}
            >
              {label}
            </button>
          ))}
        </div>
        <label>
          Reason (the customer sees this)
          <textarea required maxLength="300" placeholder="Example: the size is out of stock" {...bind("note")} />
        </label>
        {(order.status === "OPEN" || order.status === "PROCESSING") &&
          checkbox("cancelOrder", "Also cancel this order")}
        {order.status === "FULFILLED" && !order.restockedAt && checkbox("restock", "All items came back: add to stock")}
        {order.restockedAt && <p className="form-hint">The items are already back in stock.</p>}
        <FormError message={error} />
        {order.refundRequest && <p className="form-hint">Customer wrote: {order.refundRequest}</p>}
        {order.refundedAt && (
          <button
            className="secondary-button"
            type="button"
            disabled={saving}
            onClick={submit(() => onRemove(order.id))}
          >
            Remove refund record
          </button>
        )}
        <ModalActions onCancel={onClose} saving={saving}>
          {order.refundedAt ? "Save changes" : "Record refund"}
        </ModalActions>
      </form>
    </Modal>
  );
}
