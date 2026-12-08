import { useState } from "react";
import { ShoppingCart } from "lucide-react";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useSubmit } from "../../hooks/useSubmit.js";
import { formatMoney } from "../../utils/format.js";

export function RecordSaleModal({ product, onSubmit, onClose }) {
  const [quantity, setQuantity] = useState("1");
  const { error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await onSubmit(product.id, Number(quantity));
      onClose();
    });

  return (
    <Modal titleId="modal-title" title="Record a sale" subtitle={product.name} onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <div className="sale-stock">
          <span>Available stock</span>
          <b>{product.stock} units</b>
        </div>
        <label>
          Quantity sold
          <input
            autoFocus
            required
            type="number"
            min="1"
            max={product.stock}
            step="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </label>
        <div className="sale-stock sale-total">
          <span>Sale total</span>
          <b>{formatMoney(product.unitPrice * (Number(quantity) || 0))}</b>
        </div>
        <FormError message={error} />
        <ModalActions onCancel={onClose}>
          <ShoppingCart size={16} /> Confirm sale
        </ModalActions>
      </form>
    </Modal>
  );
}
