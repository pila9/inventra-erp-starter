import { Plus } from "lucide-react";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { productCategories } from "../../constants/labels.js";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";

export function AddProductModal({ defaultThreshold, onSubmit, onClose }) {
  const { form, bind } = useForm({
    name: "",
    sku: "",
    category: productCategories[0],
    incoming: "0",
    stock: "0",
    unitPrice: "",
    lowStockThreshold: String(defaultThreshold),
  });
  const { error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await onSubmit({
        ...form,
        incoming: Number(form.incoming),
        stock: Number(form.stock),
        unitPrice: Number(form.unitPrice),
        lowStockThreshold: Number(form.lowStockThreshold),
      });
      onClose();
    });

  return (
    <Modal titleId="modal-title" title="Add product" subtitle="Add a new item to your inventory." onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <label>
          Product name
          <input required maxLength="120" {...bind("name")} />
        </label>
        <div className="form-grid">
          <label>
            SKU
            <input required maxLength="40" {...bind("sku")} />
          </label>
          <label>
            Category
            <select {...bind("category")}>
              {productCategories.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-grid">
          <label>
            Incoming
            <input type="number" min="0" step="1" {...bind("incoming")} />
          </label>
          <label>
            Stock on hand
            <input type="number" min="0" step="1" {...bind("stock")} />
          </label>
        </div>
        <div className="form-grid">
          <label>
            Unit price ($)
            <input required type="number" min="0" step="0.01" {...bind("unitPrice")} />
          </label>
          <label>
            Low-stock alert at
            <input type="number" min="0" step="1" {...bind("lowStockThreshold")} />
          </label>
        </div>
        <FormError message={error} />
        <ModalActions onCancel={onClose}>
          <Plus size={16} /> Add Product
        </ModalActions>
      </form>
    </Modal>
  );
}
