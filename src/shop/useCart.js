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
  const [quantities, setQuantities] = useState(savedCart);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(quantities));
    } catch {
      // Private browsing may block storage; the cart still works for this visit.
    }
  }, [quantities]);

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
