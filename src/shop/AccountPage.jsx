import { useState } from "react";
import { useForm } from "../hooks/useForm.js";
import { useMountEffect } from "../hooks/useMountEffect.js";
import { useResource } from "../hooks/useResource.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { formatDate, formatMoney } from "../utils/format.js";
import { KhqrPayment } from "./KhqrPayment.jsx";
import { shopApi } from "./shopApi.js";

const progress = ["OPEN", "PROCESSING", "FULFILLED"];
const statusText = { OPEN: "Received", PROCESSING: "Being prepared", FULFILLED: "Completed", CANCELLED: "Cancelled" };

function SignInForm({ onSignedIn }) {
  const [joining, setJoining] = useState(false);
  const { form, bind } = useForm({ name: "", email: "", password: "" });
  const { saving, error, setError, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      const { customer } = await (joining ? shopApi.register(form) : shopApi.login(form));
      onSignedIn(customer);
    });

  return (
    <section className="shop-panel narrow">
      <h1>{joining ? "Create your account" : "Sign in"}</h1>
      <p>{joining ? "It takes less than a minute." : "Sign in to add products to your bag and order."}</p>
      <form className="shop-form" onSubmit={submit}>
        {joining && (
          <label>
            Your name
            <input required maxLength="120" autoComplete="name" {...bind("name")} />
          </label>
        )}
        <label>
          Email
          <input required type="email" maxLength="254" autoComplete="email" {...bind("email")} />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            minLength={joining ? 8 : undefined}
            maxLength="128"
            autoComplete={joining ? "new-password" : "current-password"}
            {...bind("password")}
          />
          {joining && <small>At least 8 characters.</small>}
        </label>
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        <button className="shop-button" type="submit" disabled={saving}>
          {saving ? "Please wait…" : joining ? "Create account" : "Sign in"}
        </button>
      </form>
      <p className="centered">
        {joining ? "Already have an account?" : "New here?"}{" "}
        <button
          className="link-button"
          type="button"
          onClick={() => {
            setJoining(!joining);
            setError("");
          }}
        >
          {joining ? "Sign in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}

function MyOrders({ customer, khqr, onSignOut }) {
  const orders = useResource(shopApi.myOrders, { initialLoading: true });
  useMountEffect(() => {
    orders.load();
  });

  return (
    <section className="shop-panel narrow">
      <h1>Hello, {customer.name}</h1>
      <p>
        {customer.email} ·{" "}
        <button className="link-button" type="button" onClick={onSignOut}>
          Sign out
        </button>
      </p>
      <h2>My orders</h2>
      {orders.loading && <p>Loading…</p>}
      {orders.error && (
        <p className="shop-error" role="alert">
          {orders.error}
        </p>
      )}
      {orders.data?.length === 0 && <p>You have no orders yet.</p>}
      {orders.data?.map((order) => (
        <article className="track-result" key={order.id}>
          <h3>
            {order.orderNumber}: {statusText[order.status] ?? order.status}
          </h3>
          {order.status !== "CANCELLED" && (
            <ol className="progress">
              {progress.map((status, index) => (
                <li key={status} className={index <= progress.indexOf(order.status) ? "done" : undefined}>
                  {statusText[status]}
                </li>
              ))}
            </ol>
          )}
          <p>
            {formatDate(order.createdAt)} · {formatMoney(order.totalAmount)}
            {order.paid && " · Payment received"}
          </p>
          <ul>
            {order.items.map((item) => (
              <li key={item.id}>
                {item.productName} × {item.quantity}
              </li>
            ))}
          </ul>
          {order.payByKhqr && !order.paid && khqr && ["OPEN", "PROCESSING"].includes(order.status) && (
            <details>
              <summary>Pay with KHQR (skip if you already paid)</summary>
              <KhqrPayment khqr={khqr} amount={order.totalAmount} orderNumber={order.orderNumber} />
            </details>
          )}
        </article>
      ))}
    </section>
  );
}

export function AccountPage({ customer, khqr, onSignedIn, onSignOut }) {
  return customer ? (
    <MyOrders customer={customer} khqr={khqr} onSignOut={onSignOut} />
  ) : (
    <SignInForm onSignedIn={onSignedIn} />
  );
}
