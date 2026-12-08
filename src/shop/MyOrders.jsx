import { Check, ShoppingBag } from "lucide-react";
import { useMountEffect } from "../hooks/useMountEffect.js";
import { useResource } from "../hooks/useResource.js";
import { formatDate, formatMoney } from "../utils/format.js";
import { KhqrPayment } from "./KhqrPayment.jsx";
import { ProductArt } from "./ProductArt.jsx";
import { shopApi } from "./shopApi.js";

const progress = ["OPEN", "PROCESSING", "FULFILLED"];
const statusText = { OPEN: "Received", PROCESSING: "Being prepared", FULFILLED: "Completed", CANCELLED: "Cancelled" };

function OrderCard({ order, khqr }) {
  const reached = progress.indexOf(order.status);
  const canPay = order.payByKhqr && !order.paid && khqr && ["OPEN", "PROCESSING"].includes(order.status);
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
        {order.paid && <span className="status-badge fulfilled">Payment received</span>}
        <span>
          Total <b>{formatMoney(order.totalAmount)}</b>
        </span>
      </footer>
      {canPay && (
        <details>
          <summary>Pay with KHQR (skip if you already paid)</summary>
          <KhqrPayment khqr={khqr} amount={order.totalAmount} orderNumber={order.orderNumber} />
        </details>
      )}
    </article>
  );
}

export function MyOrders({ khqr }) {
  const orders = useResource(shopApi.myOrders, { initialLoading: true });
  useMountEffect(() => {
    orders.load();
  });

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
        <a className="shop-button" href="#home">
          Start shopping
        </a>
      </div>
    );
  }
  return orders.data.map((order) => <OrderCard key={order.id} order={order} khqr={khqr} />);
}
