import { useState } from "react";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useSubmit } from "../../hooks/useSubmit.js";
import { formatMoney } from "../../utils/format.js";

const movements = {
  sale: { title: "Record a sale", label: "Quantity sold", action: "Confirm sale" },
  receipt: { title: "Receive stock", label: "Quantity received", action: "Add to stock" },
};

/** Takes stock out (`type="sale"`) or puts it in (`type="receipt"`). */
export function StockMovementModal({ type, product, onSubmit, onClose }) {
  const isSale = type === "sale";
  const { title, label, action } = movements[type];
  const [quantity, setQuantity] = useState(isSale ? "1" : String(product.incoming || 1));
  const { saving, error, run } = useSubmit();
  const amount = Number(quantity) || 0;

  const submit = (event) =>
    run(event, async () => {
      await onSubmit(product, Number(quantity));
      onClose();
    });

  return (
    <Modal titleId="movement-title" title={title} subtitle={product.name} onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <div className="sale-stock">
          <span>Available stock</span>
          <b>{product.stock} units</b>
        </div>
        <label>
          {label}
          <input
            autoFocus
            required
            type="number"
            min="1"
            max={isSale ? product.stock : undefined}
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </label>
        <div className="sale-stock sale-total">
          <span>{isSale ? "Sale total" : "Stock after receiving"}</span>
          <b>{isSale ? formatMoney(product.unitPrice * amount) : `${product.stock + amount} units`}</b>
        </div>
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Saving…" : action}
        </ModalActions>
      </form>
    </Modal>
  );
}
