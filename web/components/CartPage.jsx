"use client";

import Link from "next/link";
import { hrefFor } from "../lib/routes.js";
import { useState } from "react";
import { CircleCheck, ShoppingBag } from "lucide-react";
import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { formatMoney } from "../lib/format.js";
import { productLabel } from "../lib/productName.js";
import { BankPayment } from "./BankPayment.jsx";
import { KhqrPayment } from "./KhqrPayment.jsx";
import { PaywayPayment } from "./PaywayPayment.jsx";
import { ProductArt } from "./ProductArt.jsx";
import { QuantityStepper } from "./QuantityStepper.jsx";
import { shopApi } from "../lib/shopApi.js";
import { cartLines } from "../lib/useCart.js";
import { usePromoCode } from "../lib/usePromoCode.js";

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
  const subtotal = lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
  const promo = usePromoCode(lines);
  const [promoText, setPromoText] = useState("");
  const total = promo.applied ? promo.applied.total : subtotal;

  const submit = (event) =>
    run(event, async () => {
      const order = await shopApi.order({
        ...form,
        items: lines.map((line) => ({ productId: line.id, quantity: line.quantity })),
        ...(promo.applied && { promoCode: promo.applied.code }),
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
        {placed.discountCode && (
          <p>
            Promo code <b>{placed.discountCode}</b> saved you {formatMoney(placed.discountAmount)}.
          </p>
        )}
        {placed.payment === "KHQR" && khqr && (
          <KhqrPayment khqr={khqr} amount={placed.totalAmount} orderNumber={placed.orderNumber} />
        )}
        {account && <BankPayment account={account} amount={placed.totalAmount} orderNumber={placed.orderNumber} />}
        {placed.payment === "ABA PayWay" && <PaywayPayment orderId={placed.id} />}
        {(account || placed.payment === "KHQR") && (
          <p>
            After you pay, open <Link href={hrefFor("account")}>My orders</Link> and enter the transaction number.
          </p>
        )}
        <p>
          Follow it under <Link href={hrefFor("account")}>My orders</Link>. We will call you to confirm delivery.
        </p>
        <Link className="shop-button" href={hrefFor("shop")}>
          Continue shopping
        </Link>
      </section>
    );
  }

  if (!lines.length) {
    return (
      <section className="shop-panel narrow centered">
        <ShoppingBag className="big-icon" size={48} aria-hidden="true" />
        <h1>Your bag is empty</h1>
        <p>Products you add will appear here.</p>
        <Link className="shop-button" href={hrefFor("shop")}>
          Browse products
        </Link>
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
        <div className="promo-box">
          {promo.applied ? (
            <p className="promo-applied" role="status">
              <span>
                Promo code <b>{promo.applied.code}</b> applied
              </span>
              <button className="link-button" type="button" onClick={promo.remove}>
                Remove
              </button>
            </p>
          ) : (
            <>
              <label htmlFor="promo-code">Promo code</label>
              <div className="promo-row">
                <input
                  id="promo-code"
                  value={promoText}
                  maxLength="30"
                  autoCapitalize="characters"
                  autoComplete="off"
                  placeholder="Enter your code"
                  onChange={(event) => setPromoText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    if (promoText.trim() && !promo.checking)
                      promo.apply(promoText).then((ok) => ok && setPromoText(""));
                  }}
                />
                <button
                  className="shop-button secondary"
                  type="button"
                  disabled={promo.checking || !promoText.trim()}
                  onClick={() => promo.apply(promoText).then((ok) => ok && setPromoText(""))}
                >
                  {promo.checking ? "Checking…" : "Apply"}
                </button>
              </div>
            </>
          )}
          {promo.error && (
            <p className="shop-error" role="alert">
              {promo.error}
            </p>
          )}
        </div>
        {promo.applied && (
          <>
            <p className="cart-sub">
              Subtotal <span>{formatMoney(promo.applied.subtotal)}</span>
            </p>
            <p className="cart-sub discount">
              Discount ({promo.applied.code}) <span>-{formatMoney(promo.applied.discount)}</span>
            </p>
          </>
        )}
        <p className="cart-total">
          Total <b>{promo.updating ? "…" : formatMoney(total)}</b>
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
