import { Package, PackagePlus, Palette, Pencil, ShoppingCart, Trash2 } from "lucide-react";
import { formatMoney } from "../../utils/format.js";
import { productLabel } from "../../utils/productName.js";
import { stockStatus } from "../../utils/stock.js";
import { productPhotoUrl } from "./productPhotoUrl.js";

function RowAction({ icon: Icon, label, name, danger, disabled, onClick }) {
  return (
    <button
      className={danger ? "icon-button row-action danger" : "icon-button row-action"}
      type="button"
      title={label}
      aria-label={`${label}: ${name}`}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={16} />
    </button>
  );
}

export function ProductTable({
  products,
  selectedIds,
  onToggle,
  onSell,
  onReceive,
  onAddColor,
  onEdit,
  onDelete,
  onViewPhoto,
}) {
  const allSelected = products.length > 0 && products.every((product) => selectedIds.includes(product.id));

  return (
    <table className="stack-table">
      <thead>
        <tr>
          <th className="check-cell">
            <input
              aria-label="Select all products on this page"
              type="checkbox"
              checked={allSelected}
              onChange={(event) =>
                onToggle(
                  products.map((product) => product.id),
                  event.target.checked,
                )
              }
            />
          </th>
          <th>ITEM</th>
          <th>CATEGORY</th>
          <th>SKU</th>
          <th>INCOMING</th>
          <th>STOCK</th>
          <th>UNIT PRICE</th>
          <th className="action-heading">ACTION</th>
        </tr>
      </thead>
      <tbody>
        {products.map((product) => {
          const status = stockStatus(product);
          return (
            <tr key={product.id}>
              <td className="check-cell">
                <input
                  aria-label={`Select ${product.name}`}
                  type="checkbox"
                  checked={selectedIds.includes(product.id)}
                  onChange={(event) => onToggle([product.id], event.target.checked)}
                />
              </td>
              <td>
                <div className="product-cell">
                  {product.image ? (
                    <button
                      className="product-image clickable"
                      type="button"
                      title="View photo"
                      aria-label={`View photo of ${product.name}`}
                      onClick={() => onViewPhoto(product)}
                    >
                      <img src={productPhotoUrl(product)} alt="" loading="lazy" />
                    </button>
                  ) : (
                    <span className="product-image">
                      <Package size={19} />
                    </span>
                  )}
                  <span>
                    <b>{productLabel(product)}</b>
                    {product.category === "Finished Good" && product.shopCategory && (
                      <small className="in-shop">In shop · {product.shopCategory}</small>
                    )}
                  </span>
                </div>
              </td>
              <td data-label="Category">{product.category}</td>
              <td data-label="SKU">
                <code>{product.sku}</code>
              </td>
              <td data-label="Incoming">{product.incoming}</td>
              <td data-label="Stock">
                <span className="stock-value">{product.stock}</span>
                {status.className !== "good" && (
                  <span className={`stock-label ${status.className}`}>{status.label}</span>
                )}
              </td>
              <td data-label="Unit price">{formatMoney(product.unitPrice)}</td>
              <td data-label="Action">
                <div className="row-actions">
                  <RowAction
                    icon={ShoppingCart}
                    label="Record sale"
                    name={product.name}
                    disabled={product.stock < 1}
                    onClick={() => onSell(product)}
                  />
                  <RowAction
                    icon={PackagePlus}
                    label="Receive stock"
                    name={product.name}
                    onClick={() => onReceive(product)}
                  />
                  {product.category === "Finished Good" && (
                    <RowAction
                      icon={Palette}
                      label="Add color"
                      name={product.name}
                      onClick={() => onAddColor(product)}
                    />
                  )}
                  <RowAction icon={Pencil} label="Edit" name={product.name} onClick={() => onEdit(product)} />
                  <RowAction
                    icon={Trash2}
                    label="Delete"
                    name={product.name}
                    danger
                    onClick={() => onDelete(product)}
                  />
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
