import { createPortal } from "react-dom";
import { Printer } from "lucide-react";
import { Modal } from "../../components/Modal.jsx";
import { orderStatusLabels } from "../../constants/labels.js";
import { formatDate, formatMoney, salesOrderNumber } from "../../utils/format.js";

/** Printable invoice for one order. Rendered outside #root so printing shows only the invoice. */
export function InvoiceModal({ order, business, onClose }) {
  return createPortal(
    <Modal
      titleId="invoice-title"
      title={`Invoice ${salesOrderNumber(order.id)}`}
      subtitle="Print it, or choose “Save as PDF” in the print window."
      className="invoice-modal"
      onClose={onClose}
    >
      <div className="invoice">
        <header>
          <div>
            <h3>{business?.businessName || "Invoice"}</h3>
            {[business?.address, business?.phone, business?.contactEmail].filter(Boolean).map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="invoice-meta">
            <b>{salesOrderNumber(order.id)}</b>
            <p>{formatDate(order.createdAt)}</p>
            <p>{orderStatusLabels[order.status]}</p>
            {order.paidAt && <p>Paid {formatDate(order.paidAt)}</p>}
            {order.refundedAt && (
              <p>
                Refunded {formatMoney(order.refundAmount)} on {formatDate(order.refundedAt)}
              </p>
            )}
          </div>
        </header>
        <p className="invoice-customer">
          <small>BILL TO</small>
          <b>{order.customer}</b>
          {order.email && <span>{order.email}</span>}
        </p>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Unit price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.id}>
                <td>
                  {item.productName} <small>{item.sku}</small>
                </td>
                <td>{item.quantity}</td>
                <td>{formatMoney(item.unitPrice)}</td>
                <td>{formatMoney(item.quantity * item.unitPrice)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            {order.discountCode && (
              <>
                <tr>
                  <td colSpan="3">Subtotal</td>
                  <td>{formatMoney(order.totalAmount + order.discountAmount)}</td>
                </tr>
                <tr>
                  <td colSpan="3">Promo code {order.discountCode}</td>
                  <td>-{formatMoney(order.discountAmount)}</td>
                </tr>
              </>
            )}
            <tr>
              <td colSpan="3">Total</td>
              <td>{formatMoney(order.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>
        {order.notes && <p className="invoice-notes">{order.notes}</p>}
      </div>
      <div className="modal-actions">
        <button className="secondary-button" type="button" onClick={onClose}>
          Close
        </button>
        <button className="primary-button" type="button" onClick={() => window.print()}>
          <Printer size={15} /> Print
        </button>
      </div>
    </Modal>,
    document.body,
  );
}
