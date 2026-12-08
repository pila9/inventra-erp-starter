import { MoreHorizontal, Package, Trash2 } from "lucide-react";
import { formatMoney } from "../../utils/format.js";
import { stockStatus } from "../../utils/stock.js";

export function ProductTable({ products, selectedIds, onToggle, onSell, onDelete }) {
  const allSelected = products.length > 0 && products.every((product) => selectedIds.includes(product.id));

  return (
    <table>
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
                  <span className="product-image">
                    <Package size={19} />
                  </span>
                  <b>{product.name}</b>
                </div>
              </td>
              <td>{product.category}</td>
              <td>
                <code>{product.sku}</code>
              </td>
              <td>{product.incoming}</td>
              <td>
                <span className="stock-value">{product.stock}</span>
                {status.className !== "good" && (
                  <span className={`stock-label ${status.className}`}>{status.label}</span>
                )}
              </td>
              <td>{formatMoney(product.unitPrice)}</td>
              <td>
                <div className="row-actions">
                  <button
                    className="icon-button row-menu"
                    type="button"
                    aria-label={`More actions for ${product.name}`}
                    onClick={() => onSell(product)}
                    disabled={product.stock < 1}
                  >
                    <MoreHorizontal size={19} />
                  </button>
                  <button
                    className="icon-button row-delete"
                    type="button"
                    aria-label={`Delete ${product.name}`}
                    onClick={() => onDelete(product)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
