import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { productCategories } from "../../constants/labels.js";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";

const numberFields = ["incoming", "stock", "unitPrice", "lowStockThreshold"];

function initialValues(product, defaultThreshold) {
  return {
    name: product?.name ?? "",
    sku: product?.sku ?? "",
    category: product?.category ?? productCategories[0],
    incoming: String(product?.incoming ?? 0),
    stock: String(product?.stock ?? 0),
    unitPrice: String(product?.unitPrice ?? ""),
    lowStockThreshold: String(product?.lowStockThreshold ?? defaultThreshold),
  };
}

/** Add a product, or edit `product` when given. */
export function ProductFormModal({ product, defaultThreshold, onSubmit, onClose }) {
  const { form, bind } = useForm(() => initialValues(product, defaultThreshold));
  const { saving, error, run } = useSubmit();
  const categories = [...new Set([...productCategories, form.category])];

  const submit = (event) =>
    run(event, async () => {
      const input = { ...form };
      for (const field of numberFields) input[field] = Number(form[field]);
      // When editing, only send quantities the user actually changed.
      if (product) {
        for (const field of ["stock", "incoming"]) {
          if (input[field] === product[field]) delete input[field];
        }
      }
      await onSubmit(input);
      onClose();
    });

  return (
    <Modal
      titleId="modal-title"
      title={product ? "Edit product" : "Add product"}
      subtitle={product ? product.name : "Add a new item to your inventory."}
      onClose={onClose}
    >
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
              {categories.map((name) => (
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
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Saving…" : product ? "Save changes" : "Add Product"}
        </ModalActions>
      </form>
    </Modal>
  );
}
