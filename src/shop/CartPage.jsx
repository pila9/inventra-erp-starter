import { useState } from "react";
import { CircleCheck, ShoppingBag } from "lucide-react";
import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { formatMoney } from "../utils/format.js";
import { productLabel } from "../utils/productName.js";
import { BankPayment } from "./BankPayment.jsx";
import { KhqrPayment } from "./KhqrPayment.jsx";
import { PaywayPayment } from "./PaywayPayment.jsx";
import { ProductArt } from "./ProductArt.jsx";
import { QuantityStepper } from "./QuantityStepper.jsx";
import { shopApi } from "./shopApi.js";
import { cartLines } from "./useCart.js";

export function CartPage({ products, cart, customer, khqr, banks, payway, onPlaced }) {
  const { form, bind } = useForm({
    phone: customer.phone,
    address: customer.address,
    payment: "Cash on delivery",
    notes: "",
  });
  const { saving, error, run } = useSubmit();
  const [placed, setPlaced] = useState(null);
  const lines = cartLines(cart.quantities, products);
  const total = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);

  const submit = (event) =>
    run(event, async () => {
      const order = await shopApi.order({
        ...form,
        items: lines.map((line) => ({ productId: line.id, quantity: line.quantity })),
      });
      setPlaced({ ...order, payment: form.payment });
      cart.clear();
      // The server remembers these for next time; keep the profile page in step.
      onPlaced({ phone: form.phone.trim(), address: form.address.trim() });
    });

  if (placed) {
    const account = banks.find(({ bank }) => bank === placed.payment);
    return (
      <section className="shop-panel narrow centered" role="status">
        <CircleCheck className="big-icon" size={52} aria-hidden="true" />
        <h1>Thank you for your order</h1>
        <p>
          Your order number is <b>{placed.orderNumber}</b>, for {formatMoney(placed.totalAmount)}.
        </p>
        {placed.payment === "KHQR" && khqr && (
          <KhqrPayment khqr={khqr} amount={placed.totalAmount} orderNumber={placed.orderNumber} />
        )}
        {account && <BankPayment account={account} amount={placed.totalAmount} orderNumber={placed.orderNumber} />}
        {placed.payment === "ABA PayWay" && <PaywayPayment orderId={placed.id} />}
        {(account || placed.payment === "KHQR") && (
          <p>
            After you pay, open <a href="#account">My orders</a> and enter the transaction number.
          </p>
        )}
        <p>
          Follow it under <a href="#account">My orders</a>. We will call you to confirm delivery.
        </p>
        <a className="shop-button" href="#shop">
          Continue shopping
        </a>
      </section>
    );
  }

  if (!lines.length) {
    return (
      <section className="shop-panel narrow centered">
        <ShoppingBag className="big-icon" size={48} aria-hidden="true" />
        <h1>Your bag is empty</h1>
        <p>Products you add will appear here.</p>
        <a className="shop-button" href="#shop">
          Browse products
        </a>
      </section>
    );
  }

  return (
    <div className="cart-layout">
      <section className="shop-panel">
        <h1>Your bag</h1>
        <ul className="cart-lines">
          {lines.map((line) => (
            <li key={line.id}>
              <ProductArt imageUrl={line.imageUrl} category={line.shopCategory} name={line.name} className="small" />
              <span>
                <b>{productLabel(line)}</b>
                <small>{formatMoney(line.unitPrice)} each</small>
              </span>
              <QuantityStepper
                name={line.name}
                quantity={line.quantity}
                onChange={(next) => cart.setQuantity(line.id, next)}
              />
              <b className="line-total">{formatMoney(line.quantity * line.unitPrice)}</b>
            </li>
          ))}
        </ul>
        <p className="cart-total">
          Total <b>{formatMoney(total)}</b>
        </p>
      </section>
      <form className="shop-panel shop-form" onSubmit={submit}>
        <h2>Your details</h2>
        <p>
          Ordering as <b>{customer.name}</b> ({customer.email || customer.loginPhone || customer.social})
        </p>
        <label>
          Phone number
          <input required type="tel" maxLength="30" autoComplete="tel" placeholder="012 345 678" {...bind("phone")} />
        </label>
        <label>
          Delivery address
          <textarea required maxLength="300" rows="3" autoComplete="street-address" {...bind("address")} />
        </label>
        <label>
          Payment
          <select {...bind("payment")}>
            <option>Cash on delivery</option>
            {payway && <option value="ABA PayWay">ABA PayWay (confirmed automatically)</option>}
            {banks.length ? (
              banks.map(({ bank }) => (
                <option key={bank} value={bank}>
                  {bank} bank transfer
                </option>
              ))
            ) : (
              <option>Bank transfer</option>
            )}
            {khqr && <option value="KHQR">KHQR (scan to pay)</option>}
          </select>
        </label>
        {form.payment === "KHQR" && <small>Your QR code appears after you place the order.</small>}
        {banks.some(({ bank }) => bank === form.payment) && (
          <small>The account number appears after you place the order.</small>
        )}
        <label>
          Note (optional)
          <textarea maxLength="400" rows="3" {...bind("notes")} />
        </label>
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        <button className="shop-button" type="submit" disabled={saving}>
          {saving ? "Sending…" : "Place order"}
        </button>
        <small>You pay nothing now. We call to confirm your order.</small>
      </form>
    </div>
  );
}
