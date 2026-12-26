"use client";

import { useEffect, useRef, useState } from "react";
import { CircleCheck } from "lucide-react";
import { useSubmit } from "../hooks/useSubmit.js";
import { shopApi } from "../lib/shopApi.js";

const checkEveryMs = 5000;

/** Shows an ABA PayWay QR and watches until the payment is confirmed. */
export function PaywayPayment({ orderId, onPaid }) {
  const [qr, setQr] = useState(null);
  const [state, setState] = useState("waiting");
  const { saving, error, run } = useSubmit();
  const paidHandler = useRef(onPaid);
  paidHandler.current = onPaid;

  const start = (event) =>
    run(event, async () => {
      setState("waiting");
      setQr(await shopApi.paywayQr(orderId));
    });

  useEffect(() => {
    if (!qr || state !== "waiting") return undefined;
    let stopped = false;
    let timer;
    // One check at a time: the next is planned only after this one answers.
    async function check() {
      const paid = await shopApi.paywayCheck(orderId).then(
        (answer) => answer.paid,
        // A failed check is not a failed payment; try again.
        () => false,
      );
      if (stopped) return;
      if (paid) {
        setState("paid");
        paidHandler.current?.();
      } else if (Date.now() > new Date(qr.expiresAt).getTime()) {
        setState("expired");
      } else {
        timer = setTimeout(check, checkEveryMs);
      }
    }
    timer = setTimeout(check, checkEveryMs);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [qr, state, orderId]);

  if (state === "paid") {
    return (
      <p className="payway-paid" role="status">
        <CircleCheck size={20} aria-hidden="true" /> Payment received. Thank you!
      </p>
    );
  }

  return (
    <div className="khqr-payment">
      {qr && state === "waiting" ? (
        <>
          {qr.test && (
            <p className="khqr-demo" role="alert">
              Test mode. Do not send real money.
            </p>
          )}
          <img src={qr.qrImage} alt="ABA PayWay QR code" />
          {qr.deeplink && (
            <a className="shop-button secondary" href={qr.deeplink}>
              Open ABA Mobile
            </a>
          )}
          <p role="status">Waiting for your payment… keep this page open.</p>
        </>
      ) : (
        <>
          {state === "expired" && <p>That code expired.</p>}
          <button className="shop-button" type="button" onClick={start} disabled={saving}>
            {saving ? "Please wait…" : "Pay now with ABA PayWay"}
          </button>
        </>
      )}
      {error && (
        <p className="shop-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
