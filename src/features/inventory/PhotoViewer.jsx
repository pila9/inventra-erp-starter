import { Pencil } from "lucide-react";
import { Modal } from "../../components/Modal.jsx";
import { productLabel } from "../../utils/productName.js";
import { productPhotoUrl } from "./productPhotoUrl.js";

/** Shows a product's photo large. */
export function PhotoViewer({ product, onEdit, onClose }) {
  return (
    <Modal
      titleId="photo-title"
      title={productLabel(product)}
      subtitle={`SKU ${product.sku}`}
      className="photo-viewer"
      onClose={onClose}
    >
      <div className="photo-viewer-body">
        <img src={productPhotoUrl(product)} alt={`Photo of ${product.name}`} />
        <button className="secondary-button" type="button" onClick={() => onEdit(product)}>
          <Pencil size={15} /> Change photo
        </button>
      </div>
    </Modal>
  );
}
