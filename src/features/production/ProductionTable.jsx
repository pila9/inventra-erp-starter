import { Check } from "lucide-react";
import { StatusBadge } from "../../components/Controls.jsx";
import { productionStatusLabels } from "../../constants/labels.js";
import { formatDate, productionOrderNumber } from "../../utils/format.js";

export function ProductionTable({ orders, onComplete, onCancel }) {
  return (
    <div className="production-table-wrap">
      <table className="stack-table production-table">
        <thead>
          <tr>
            <th>ORDER</th>
            <th>FINISHED PRODUCT</th>
            <th>QUANTITY</th>
            <th>BILL OF MATERIALS</th>
            <th>STATUS</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <code>{productionOrderNumber(order.id)}</code>
                <small className="order-date">{formatDate(order.createdAt)}</small>
              </td>
              <td data-label="Finished product">
                <b>{order.outputProduct.name}</b>
                <small className="order-date">{order.outputProduct.sku}</small>
              </td>
              <td data-label="Quantity">
                <b>{order.quantity}</b> units
              </td>
              <td data-label="Bill of materials">
                <div className="bom-list">
                  {order.materials.map((material) => (
                    <span key={material.id}>
                      {material.product.name}
                      <small>{material.quantityPerUnit * order.quantity} required</small>
                    </span>
                  ))}
                </div>
              </td>
              <td data-label="Status">
                <StatusBadge status={order.status} labels={productionStatusLabels} />
              </td>
              <td data-label="Action">
                {order.status === "PLANNED" ? (
                  <div className="production-actions">
                    <button className="complete-order" type="button" onClick={() => onComplete(order.id)}>
                      <Check size={14} /> Complete
                    </button>
                    <button className="cancel-order" type="button" onClick={() => onCancel(order.id)}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <span className="completed-date">{order.completedAt ? formatDate(order.completedAt) : "—"}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
