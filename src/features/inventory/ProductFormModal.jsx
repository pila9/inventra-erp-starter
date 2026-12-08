import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { productCategories, shopSections } from "../../constants/labels.js";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";
import { productPhotoUrl } from "./productPhotoUrl.js";
import { productWarnings } from "./productWarnings.js";
import { ShopFields } from "./ShopFields.jsx";
import { useState } from "react";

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
    // A new product starts unanswered, so putting it in the shop cannot be forgotten.
    shopCategory: product ? product.shopCategory || "none" : "",
    size: product?.size ?? "",
    color: product?.color ?? "",
    description: product?.description ?? "",
  };
}

/** What another color of `source` shares with it. The rest is for the user to enter. */
function colorCopy(source, defaultThreshold) {
  return { ...initialValues(source, defaultThreshold), sku: "", color: "", stock: "0", incoming: "0" };
}

/** Add a product, edit `product` when given, or add another color of `copyOf`. */
export function ProductFormModal({ product, copyOf, products, defaultThreshold, onSubmit, onClose }) {
  const { form, bind } = useForm(() =>
    copyOf ? colorCopy(copyOf, defaultThreshold) : initialValues(product, defaultThreshold),
  );
  const { saving, error, setError, run } = useSubmit();
  const [photo, setPhoto] = useState("");
  const currentPhoto = product?.image ? productPhotoUrl(product) : "";
  const categories = [...new Set([...productCategories, form.category])];
  const others = products.filter((other) => other.id !== product?.id);
  const warnings = productWarnings(form, others, Boolean(photo || currentPhoto));

  const submit = (event) =>
    run(event, async () => {
      const input = { ...form };
      for (const field of numberFields) input[field] = Number(form[field]);
      if (!shopSections.includes(input.shopCategory)) input.shopCategory = "";
      // When editing, only send quantities the user actually changed.
      if (product) {
        for (const field of ["stock", "incoming"]) {
          if (input[field] === product[field]) delete input[field];
        }
      }
      await onSubmit(input, photo);
      onClose();
    });

  return (
    <Modal
      titleId="modal-title"
      title={product ? "Edit product" : copyOf ? "Add color" : "Add product"}
      subtitle={
        product
          ? product.name
          : copyOf
            ? `Another color of ${copyOf.name}. Enter its color, SKU, stock and photo.`
            : "Add a new item to your inventory."
      }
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
        {copyOf && !copyOf.color && (
          <p className="form-hint">The first one has no color yet. Edit it too and type its color.</p>
        )}
        <ShopFields
          bind={bind}
          colorRequired={Boolean(copyOf)}
          sellable={form.category === "Finished Good"}
          photo={photo}
          currentPhoto={currentPhoto}
          onPhoto={setPhoto}
          onError={setError}
        />
        {warnings.length > 0 && (
          <div className="form-warnings" role="status">
            <b>Please check (you can still save)</b>
            <ul>
              {warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </div>
        )}
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Saving…" : product ? "Save changes" : copyOf ? "Add color" : "Add Product"}
        </ModalActions>
      </form>
    </Modal>
  );
}
