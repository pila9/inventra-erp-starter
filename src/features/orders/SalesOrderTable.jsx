import { StatusBadge } from "../../components/Controls.jsx";
import { orderStatusLabels } from "../../constants/labels.js";
import { formatDate, formatMoney, salesOrderNumber } from "../../utils/format.js";

export function SalesOrderTable({ orders, onProcess, onFulfill, onCancel, onInvoice, onSetPaid }) {
  return (
    <div className="production-table-wrap">
      <table className="stack-table production-table sales-order-table">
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
                <td data-label="Customer">
                  <b>{order.customer}</b>
                  {order.email && <small className="order-date">{order.email}</small>}
                  {order.notes && <small className="order-notes">{order.notes}</small>}
                </td>
                <td data-label="Items">
                  <div className="sales-order-items">
                    {order.items.map((item) => (
                      <span key={item.id}>
                        {item.productName} × {item.quantity}
                        <small>{item.sku}</small>
                      </span>
                    ))}
                  </div>
                </td>
                <td data-label="Total">
                  <b>{formatMoney(order.totalAmount)}</b>
                </td>
                <td data-label="Status">
                  <StatusBadge status={order.status} labels={orderStatusLabels} />
                  <small className={order.paidAt ? "payment-tag paid" : "payment-tag"}>
                    {order.paidAt ? `Paid ${formatDate(order.paidAt)}` : "Not paid"}
                  </small>
                </td>
                <td data-label="Action">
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
                    {(order.status !== "CANCELLED" || order.paidAt) && (
                      <button className="complete-order" type="button" onClick={() => onSetPaid(order)}>
                        {order.paidAt ? "Mark not paid" : "Mark as paid"}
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
