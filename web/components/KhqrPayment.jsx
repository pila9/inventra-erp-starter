"use client";

import { formatMoney } from "../lib/format.js";

/** The code to scan, with what to pay and which order it is for. */
export function KhqrPayment({ khqr, amount, orderNumber }) {
  return (
    <div className="khqr-payment">
      {khqr.demo && (
        <p className="khqr-demo" role="alert">
          This is a demo shop. Do not send real money.
        </p>
      )}
      <img src={khqr.imageUrl} alt={`KHQR code of ${khqr.name}`} />
      <p>
        Scan with your bank app and pay <b>{formatMoney(amount)}</b> to <b>{khqr.name}</b>.
        <br />
        Write <b>{orderNumber}</b> in the remark. We check the payment before we send your order.
      </p>
    </div>
  );
}
