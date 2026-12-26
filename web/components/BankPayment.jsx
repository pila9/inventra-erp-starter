"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import { formatMoney } from "../lib/format.js";

/** Where to send a bank transfer, how much, and which order it is for. */
export function BankPayment({ account, amount, orderNumber }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(account.accountNumber);
      setCopied(true);
    } catch {
      // The number is on screen, so the customer can still type it.
      setCopied(false);
    }
  }

  return (
    <div className="bank-payment">
      {account.demo && (
        <p className="khqr-demo" role="alert">
          This is a demo shop. Do not send real money.
        </p>
      )}
      <dl>
        <dt>Bank</dt>
        <dd>{account.bank}</dd>
        <dt>Account name</dt>
        <dd>{account.accountName}</dd>
        <dt>Account number</dt>
        <dd>
          {account.accountNumber}
          <button className="link-button" type="button" onClick={copy}>
            <Copy size={14} aria-hidden="true" /> {copied ? "Copied" : "Copy"}
          </button>
        </dd>
        <dt>Amount</dt>
        <dd>{formatMoney(amount)}</dd>
        <dt>Remark</dt>
        <dd>{orderNumber}</dd>
      </dl>
    </div>
  );
}
