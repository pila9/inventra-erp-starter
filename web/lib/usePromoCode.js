"use client";

import { useEffect, useState } from "react";
import { shopApi } from "./shopApi.js";

/**
 * The promo code applied to the bag. The server works out every discount; this only asks it and shows the answer.
 * When the bag changes, the server is asked again, and the code is dropped if it no longer fits.
 */
export function usePromoCode(lines) {
  const itemsKey = JSON.stringify(lines.map((line) => ({ productId: line.id, quantity: line.quantity })));
  const [applied, setApplied] = useState(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const appliedCode = applied?.code;
  const checkedKey = applied?.itemsKey;

  useEffect(() => {
    if (!appliedCode || checkedKey === itemsKey) return;
    if (itemsKey === "[]") {
      setApplied(null);
      return;
    }
    let current = true;
    shopApi
      .checkPromo({ code: appliedCode, items: JSON.parse(itemsKey) })
      .then((result) => current && setApplied({ ...result, itemsKey }))
      .catch((failure) => {
        if (!current) return;
        setApplied(null);
        setError(failure.message);
      });
    return () => {
      current = false;
    };
  }, [appliedCode, checkedKey, itemsKey]);

  async function apply(code) {
    setError("");
    setChecking(true);
    try {
      setApplied({ ...(await shopApi.checkPromo({ code, items: JSON.parse(itemsKey) })), itemsKey });
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setChecking(false);
    }
  }

  function remove() {
    setApplied(null);
    setError("");
  }

  // While the server is asked again after a change to the bag, the old discount is not trusted.
  const current = applied && applied.itemsKey === itemsKey ? applied : null;
  return { applied: current, updating: Boolean(applied) && !current, error, checking, apply, remove };
}
