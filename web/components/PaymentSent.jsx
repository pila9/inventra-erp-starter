"use client";

import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { shopApi } from "../lib/shopApi.js";

/** "I have paid": sends the transaction number so staff can find the money in their bank. */
export function PaymentSent({ orderId, sent, onSent }) {
  const { form, bind } = useForm({ paymentRef: "" });
  const { saving, error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await shopApi.paymentSent(orderId, form.paymentRef);
      await onSent();
    });

  return (
    <form className="shop-form" onSubmit={submit}>
      <label>
        {sent ? "Send a different transaction number" : "Paid? Enter the transaction number"}
        <input required minLength="4" maxLength="60" placeholder="From your bank receipt" {...bind("paymentRef")} />
      </label>
      {error && (
        <p className="shop-error" role="alert">
          {error}
        </p>
      )}
      <button className="shop-button" type="submit" disabled={saving}>
        {saving ? "Please wait…" : "I have paid"}
      </button>
    </form>
  );
}
