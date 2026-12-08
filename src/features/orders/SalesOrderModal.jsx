import { Plus, X } from "lucide-react";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { formatMoney } from "../../utils/format.js";
import { productLabel } from "../../utils/productName.js";

const maxItems = 50;
const blankItem = { productId: "", quantity: "1" };

export function SalesOrderModal({ products, customers, onSubmit, onClose }) {
  const { form, setForm, bind, addRow, removeRow, updateRow } = useForm(() => ({
    customer: "",
    email: "",
    notes: "",
    items: [{ ...blankItem, productId: products[0] ? String(products[0].id) : "" }],
  }));
  const { saving, error, run } = useSubmit();
  const productFor = (item) => products.find((product) => product.id === Number(item.productId));
  const total = form.items.reduce(
    (sum, item) => sum + (productFor(item)?.unitPrice || 0) * (Number(item.quantity) || 0),
    0,
  );

  /** Copies a saved customer into the order; the fields stay editable. */
  function pickCustomer(id) {
    const customer = customers.find((candidate) => candidate.id === Number(id));
    if (customer) setForm((current) => ({ ...current, customer: customer.name, email: customer.email }));
  }

  const submit = (event) =>
    run(event, async () => {
      await onSubmit({
        ...form,
        items: form.items.map((item) => ({ productId: Number(item.productId), quantity: Number(item.quantity) })),
      });
      onClose();
    });

  /** Products not already chosen on another row. */
  const availableFor = (index) =>
    products.filter(
      (product) => !form.items.some((row, position) => position !== index && row.productId === String(product.id)),
    );

  return (
    <Modal
      titleId="sales-order-modal-title"
      title="Create customer order"
      subtitle="Add customer details and the products they ordered."
      className="production-modal sales-order-modal"
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        {customers.length > 0 && (
          <label>
            Saved customer (optional)
            <select defaultValue="" onChange={(event) => pickCustomer(event.target.value)}>
              <option value="">Type a new customer below</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Customer name
          <input required maxLength="120" {...bind("customer")} />
        </label>
        <label>
          Email (optional)
          <input type="email" maxLength="254" {...bind("email")} />
        </label>
        <div className="bom-form-header">
          <b>Order items</b>
          <span>Current product prices are saved to the order</span>
        </div>
        {form.items.map((item, index) => {
          const product = productFor(item);
          return (
            <div className="sales-item-row" key={index}>
              <label>
                Finished product
                <select
                  required
                  value={item.productId}
                  onChange={(event) => updateRow("items", index, "productId", event.target.value)}
                >
                  <option value="">Select a product</option>
                  {availableFor(index).map((option) => (
                    <option key={option.id} value={option.id}>
                      {productLabel(option)} · {formatMoney(option.unitPrice)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Qty
                <input
                  required
                  type="number"
                  min="1"
                  max={product?.stock || undefined}
                  step="1"
                  value={item.quantity}
                  onChange={(event) => updateRow("items", index, "quantity", event.target.value)}
                />
              </label>
              {form.items.length > 1 && (
                <button
                  className="remove-material"
                  type="button"
                  aria-label="Remove item"
                  onClick={() => removeRow("items", index)}
                >
                  <X size={16} />
                </button>
              )}
              {product && (
                <small className="material-availability">
                  {product.stock} available · {formatMoney(product.unitPrice * Number(item.quantity || 0))} line total
                </small>
              )}
            </div>
          );
        })}
        {form.items.length < maxItems && (
          <button className="add-material" type="button" onClick={() => addRow("items", blankItem)}>
            <Plus size={15} /> Add another product
          </button>
        )}
        <label>
          Order notes (optional)
          <input maxLength="500" {...bind("notes")} />
        </label>
        <div className="sale-stock sale-total">
          <span>Order total</span>
          <b>{formatMoney(total)}</b>
        </div>
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Creating…" : "Create order"}
        </ModalActions>
      </form>
    </Modal>
  );
}
