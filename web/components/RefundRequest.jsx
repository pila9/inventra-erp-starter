"use client";

import { useForm } from "../hooks/useForm.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { shopApi } from "../lib/shopApi.js";

/** Lets a customer ask for their money back. Staff answer from the admin Orders page. */
export function RefundRequest({ orderId, onSent }) {
  const { form, bind } = useForm({ message: "" });
  const { saving, error, run } = useSubmit();

  const submit = (event) =>
    run(event, async () => {
      await shopApi.requestRefund(orderId, form.message);
      await onSent();
    });

  return (
    <details>
      <summary>Ask for a refund</summary>
      <form className="shop-form refund-request" onSubmit={submit}>
        <label>
          What happened?
          <textarea required rows="3" maxLength="300" {...bind("message")} />
        </label>
        {error && (
          <p className="shop-error" role="alert">
            {error}
          </p>
        )}
        <button className="shop-button secondary" type="submit" disabled={saving}>
          {saving ? "Please wait…" : "Send request"}
        </button>
      </form>
    </details>
  );
}
