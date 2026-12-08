import { StatusBadge } from "../../components/Controls.jsx";
import { orderStatusLabels } from "../../constants/labels.js";
import { formatDate, formatMoney, salesOrderNumber } from "../../utils/format.js";

export function SalesOrderTable({ orders, onProcess, onFulfill, onCancel, onInvoice }) {
  return (
    <div className="production-table-wrap">
      <table className="production-table sales-order-table">
        <thead>
          <tr>
            <th>ORDER</th>
            <th>CUSTOMER</th>
            <th>ITEMS</th>
            <th>TOTAL</th>
            <th>STATUS</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const isPending = order.status === "OPEN" || order.status === "PROCESSING";
            return (
              <tr key={order.id}>
                <td>
                  <code>{salesOrderNumber(order.id)}</code>
                  <small className="order-date">{formatDate(order.createdAt)}</small>
                </td>
                <td>
                  <b>{order.customer}</b>
                  {order.email && <small className="order-date">{order.email}</small>}
                </td>
                <td>
                  <div className="sales-order-items">
                    {order.items.map((item) => (
                      <span key={item.id}>
                        {item.productName} × {item.quantity}
                        <small>{item.sku}</small>
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <b>{formatMoney(order.totalAmount)}</b>
                </td>
                <td>
                  <StatusBadge status={order.status} labels={orderStatusLabels} />
                </td>
                <td>
                  <div className="production-actions">
                    {order.status === "OPEN" && (
                      <button className="complete-order" type="button" onClick={() => onProcess(order.id)}>
                        Process
                      </button>
                    )}
                    {isPending && (
                      <button className="fulfill-order" type="button" onClick={() => onFulfill(order.id)}>
                        Fulfill
                      </button>
                    )}
                    {isPending && (
                      <button className="cancel-order" type="button" onClick={() => onCancel(order.id)}>
                        Cancel
                      </button>
                    )}
                    {order.status !== "CANCELLED" && (
                      <button className="complete-order" type="button" onClick={() => onInvoice(order)}>
                        Invoice
                      </button>
                    )}
                    {order.status === "FULFILLED" && (
                      <span className="completed-date">{order.fulfilledAt ? formatDate(order.fulfilledAt) : "—"}</span>
                    )}
                    {order.status === "CANCELLED" && <span className="completed-date">—</span>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
