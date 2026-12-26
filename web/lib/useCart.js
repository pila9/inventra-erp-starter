"use client";

import { useEffect, useState } from "react";

const storageKey = "inventra-shop-cart";
export const maxQuantity = 100;

function savedCart() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

/** The cart as `{ productId: quantity }`, kept in the browser between visits. */
export function useCart() {
  // Empty on the server and on the first paint, so both agree; the saved cart is read right after.
  const [quantities, setQuantities] = useState({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setQuantities(savedCart());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(quantities));
    } catch {
      // Private browsing may block storage; the cart still works for this visit.
    }
  }, [quantities, loaded]);

  /** Zero or less removes the product. */
  const setQuantity = (id, quantity) =>
    setQuantities((current) => {
      const next = { ...current, [id]: Math.min(maxQuantity, Math.floor(quantity)) };
      if (!(next[id] > 0)) delete next[id];
      return next;
    });

  const clear = () => setQuantities({});

  return { quantities, setQuantity, clear };
}

/** Cart rows for products that are still on sale. */
export const cartLines = (quantities, products) =>
  products
    .filter((product) => quantities[product.id])
    .map((product) => ({ ...product, quantity: quantities[product.id] }));
