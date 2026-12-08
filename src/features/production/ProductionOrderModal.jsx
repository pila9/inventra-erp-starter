import { Plus, X } from "lucide-react";
import { FormError } from "../../components/Feedback.jsx";
import { Modal, ModalActions } from "../../components/Modal.jsx";
import { useForm } from "../../hooks/useForm.js";
import { useSubmit } from "../../hooks/useSubmit.js";

const maxMaterials = 50;
const blankMaterial = { productId: "", quantityPerUnit: "1" };
const firstId = (products) => (products[0] ? String(products[0].id) : "");

export function ProductionOrderModal({ finishedGoods, rawMaterials, onSubmit, onClose }) {
  const { form, bind, addRow, removeRow, updateRow } = useForm(() => ({
    outputProductId: firstId(finishedGoods),
    quantity: "1",
    materials: [{ ...blankMaterial, productId: firstId(rawMaterials) }],
  }));
  const { saving, error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await onSubmit({
        outputProductId: Number(form.outputProductId),
        quantity: Number(form.quantity),
        materials: form.materials.map((material) => ({
          productId: Number(material.productId),
          quantityPerUnit: Number(material.quantityPerUnit),
        })),
      });
      onClose();
    });

  /** Materials not already chosen on another row. */
  const availableFor = (index) =>
    rawMaterials.filter(
      (product) => !form.materials.some((row, position) => position !== index && row.productId === String(product.id)),
    );

  return (
    <Modal
      titleId="production-modal-title"
      title="New production order"
      subtitle="Choose an output and define the raw materials per unit."
      className="production-modal"
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <label>
          Finished product
          <select required {...bind("outputProductId")}>
            <option value="">Select finished product</option>
            {finishedGoods.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name} · {product.sku}
              </option>
            ))}
          </select>
        </label>
        <label>
          Production quantity
          <input required type="number" min="1" step="1" {...bind("quantity")} />
        </label>
        <div className="bom-form-header">
          <b>Bill of materials</b>
          <span>Required quantity for one finished unit</span>
        </div>
        {form.materials.map((material, index) => {
          const selected = rawMaterials.find((product) => product.id === Number(material.productId));
          return (
            <div className="bom-form-row" key={index}>
              <label>
                Raw material
                <select
                  required
                  value={material.productId}
                  onChange={(event) => updateRow("materials", index, "productId", event.target.value)}
                >
                  <option value="">Select a raw material</option>
                  {availableFor(index).map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} · {product.stock} in stock
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Per unit
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={material.quantityPerUnit}
                  onChange={(event) => updateRow("materials", index, "quantityPerUnit", event.target.value)}
                />
              </label>
              {form.materials.length > 1 && (
                <button
                  className="remove-material"
                  type="button"
                  aria-label="Remove material"
                  onClick={() => removeRow("materials", index)}
                >
                  <X size={16} />
                </button>
              )}
              {selected && (
                <small className="material-availability">
                  {selected.stock} available · {Number(material.quantityPerUnit || 0) * Number(form.quantity || 0)}{" "}
                  required
                </small>
              )}
            </div>
          );
        })}
        {form.materials.length < maxMaterials && (
          <button className="add-material" type="button" onClick={() => addRow("materials", blankMaterial)}>
            <Plus size={15} /> Add raw material
          </button>
        )}
        <FormError message={error} />
        <ModalActions onCancel={onClose} saving={saving}>
          {saving ? "Creating…" : "Create order"}
        </ModalActions>
      </form>
    </Modal>
  );
}
