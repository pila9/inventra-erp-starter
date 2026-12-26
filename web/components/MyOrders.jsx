"use client";

import Link from "next/link";
import { hrefFor } from "../lib/routes.js";
import { Check, ShoppingBag } from "lucide-react";
import { useMountEffect } from "../hooks/useMountEffect.js";
import { useResource } from "../hooks/useResource.js";
import { formatDate, formatMoney } from "../lib/format.js";
import { ChatLinks, chatChannels } from "./ChatLinks.jsx";
import { BankPayment } from "./BankPayment.jsx";
import { KhqrPayment } from "./KhqrPayment.jsx";
import { PaymentSent } from "./PaymentSent.jsx";
import { PaywayPayment } from "./PaywayPayment.jsx";
import { ProductArt } from "./ProductArt.jsx";
import { RefundRequest } from "./RefundRequest.jsx";
import { shopApi } from "../lib/shopApi.js";

const progress = ["OPEN", "PROCESSING", "FULFILLED"];
const statusText = { OPEN: "Received", PROCESSING: "Being prepared", FULFILLED: "Completed", CANCELLED: "Cancelled" };

function OrderCard({ order, khqr, banks, business, onChanged }) {
  const reached = progress.indexOf(order.status);
  const account = banks.find(({ bank }) => bank === order.payMethod);
  const checking = order.paymentRef && !order.paid && !order.refund && !order.paymentIssue;
  return (
    <article className="order-card">
      <header>
        <div>
          <h3>{order.orderNumber}</h3>
          <small>{formatDate(order.createdAt)}</small>
        </div>
        <span className={`status-badge ${order.status.toLowerCase()}`}>{statusText[order.status] ?? order.status}</span>
      </header>
      {order.status !== "CANCELLED" && (
        <ol className="order-steps">
          {progress.map((status, index) => (
            <li key={status} className={index <= reached ? "done" : undefined}>
              <span aria-hidden="true">{index <= reached ? <Check size={13} /> : index + 1}</span>
              {statusText[status]}
            </li>
          ))}
        </ol>
      )}
      {order.paymentIssue && (
        <div className="order-alert" role="alert">
          <b>There is a problem with your payment</b>
          <p>{order.paymentIssue}</p>
          <p>
            Tell us your order number, <b>{order.orderNumber}</b>.{" "}
            {!chatChannels(business).length && <Link href={hrefFor("contact")}>Contact us</Link>}
          </p>
          <ChatLinks business={business} />
        </div>
      )}
      {order.refund && (
        <div className="order-alert refunded">
          <b>
            We refunded {formatMoney(order.refund.amount)} on {formatDate(order.refund.date)}
          </b>
          <p>{order.refund.note}</p>
        </div>
      )}
      {order.refundRequest && !order.refund && !order.refundReply && (
        <div className="order-alert refunded" role="status">
          <b>We got your refund request</b>
          <p>{order.refundRequest}</p>
          <p>We will check it and contact you.</p>
          <ChatLinks business={business} />
        </div>
      )}
      {order.refundReply && !order.refund && (
        <div className="order-alert">
          <b>We could not give a refund</b>
          <p>{order.refundReply}</p>
          <ChatLinks business={business} />
        </div>
      )}
      {checking && (
        <div className="order-alert refunded" role="status">
          <b>We are checking your payment</b>
          <p>Transaction number: {order.paymentRef}</p>
        </div>
      )}
      <ul className="order-items">
        {order.items.map((item) => (
          <li key={item.id}>
            <ProductArt imageUrl={item.imageUrl} category={item.category} name={item.productName} />
            <span>
              {item.productName}
              <small>
                {formatMoney(item.unitPrice)} × {item.quantity}
              </small>
            </span>
            <b>{formatMoney(item.unitPrice * item.quantity)}</b>
          </li>
        ))}
      </ul>
      <footer>
        {order.discountCode && (
          <span className="order-discount">
            Promo code {order.discountCode} <b>-{formatMoney(order.discountAmount)}</b>
          </span>
        )}
        {order.paid && !order.refund && <span className="status-badge fulfilled">Payment received</span>}
        <span>
          Total <b>{formatMoney(order.totalAmount)}</b>
        </span>
      </footer>
      {order.canSendPaymentRef && (
        // Open until they have told us, and again if something was wrong.
        <details key={order.paymentRef + order.paymentIssue} open={!checking}>
          <summary>{checking ? "Payment details" : "How to pay"}</summary>
          <div className="pay-steps">
            {order.payMethod === "KHQR" && khqr && (
              <KhqrPayment khqr={khqr} amount={order.totalAmount} orderNumber={order.orderNumber} />
            )}
            {account && <BankPayment account={account} amount={order.totalAmount} orderNumber={order.orderNumber} />}
            <PaymentSent orderId={order.id} sent={Boolean(order.paymentRef)} onSent={onChanged} />
          </div>
        </details>
      )}
      {order.canPayWithPayway && <PaywayPayment orderId={order.id} onPaid={onChanged} />}
      {order.canRequestRefund && <RefundRequest orderId={order.id} onSent={onChanged} />}
    </article>
  );
}

export function MyOrders({ khqr, banks, business }) {
  const orders = useResource(shopApi.myOrders, { initialLoading: true });
  useMountEffect(() => {
    orders.load();
  });

  // Fetched quietly, so the list does not blink to "Loading…" after a request is sent.
  const reload = async () => orders.setData(await shopApi.myOrders());

  if (orders.loading) return <p className="empty-state">Loading…</p>;
  if (orders.error) {
    return (
      <p className="shop-error" role="alert">
        {orders.error}
      </p>
    );
  }
  if (!orders.data?.length) {
    return (
      <div className="shop-panel centered">
        <ShoppingBag className="big-icon" size={36} aria-hidden="true" />
        <h2>No orders yet</h2>
        <p>When you order something, you can follow it here.</p>
        <Link className="shop-button" href={hrefFor("home")}>
          Start shopping
        </Link>
      </div>
    );
  }
  return orders.data.map((order) => (
    <OrderCard key={order.id} order={order} khqr={khqr} banks={banks} business={business} onChanged={reload} />
  ));
}
