import { FileSpreadsheet } from "lucide-react";
import { EmptyState } from "../../components/Feedback.jsx";
import { CardHeader } from "../../components/Page.jsx";
import { formatMoney, plural } from "../../utils/format.js";

export function OrderDetailsTable({ rows, from, to }) {
  return (
    <section className="production-card report-detail-card">
      <CardHeader
        title="Fulfilled order details"
        description={`${plural(rows.length, "product line")} · ${from} to ${to}`}
      />
      {rows.length ? (
        <div className="production-table-wrap">
          <table className="production-table report-details-table">
            <thead>
              <tr>
                <th>ORDER</th>
                <th>FULFILLED</th>
                <th>CUSTOMER</th>
                <th>PRODUCT</th>
                <th>SKU</th>
                <th>QTY</th>
                <th>UNIT PRICE</th>
                <th>LINE TOTAL</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={`${row.orderNumber}-${row.sku}-${index}`}>
                  <td>
                    <code>{row.orderNumber}</code>
                  </td>
                  <td>{row.fulfilledAt}</td>
                  <td>{row.customer}</td>
                  <td>{row.productName}</td>
                  <td>
                    <code>{row.sku}</code>
                  </td>
                  <td>{row.quantity}</td>
                  <td>{formatMoney(row.unitPrice)}</td>
                  <td>
                    <b>{formatMoney(row.lineTotal)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={FileSpreadsheet}
          iconSize={25}
          title="No fulfilled orders in this date range"
          message="Try a wider date range or fulfill a customer order."
        />
      )}
    </section>
  );
}
