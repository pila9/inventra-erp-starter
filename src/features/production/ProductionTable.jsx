import { Check } from "lucide-react";
import { StatusBadge } from "../../components/Controls.jsx";
import { productionStatusLabels } from "../../constants/labels.js";
import { formatDate, productionOrderNumber } from "../../utils/format.js";

export function ProductionTable({ orders, onComplete, onCancel }) {
  return (
    <div className="production-table-wrap">
      <table className="production-table">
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
              <td>
                <b>{order.outputProduct.name}</b>
                <small className="order-date">{order.outputProduct.sku}</small>
              </td>
              <td>
                <b>{order.quantity}</b> units
              </td>
              <td>
                <div className="bom-list">
                  {order.materials.map((material) => (
                    <span key={material.id}>
                      {material.product.name}
                      <small>{material.quantityPerUnit * order.quantity} required</small>
                    </span>
                  ))}
                </div>
              </td>
              <td>
                <StatusBadge status={order.status} labels={productionStatusLabels} />
              </td>
              <td>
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
