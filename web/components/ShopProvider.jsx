"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useMountEffect } from "../hooks/useMountEffect.js";
import { useResource } from "../hooks/useResource.js";
import { groupProducts } from "../lib/catalog.js";
import { shopApi } from "../lib/shopApi.js";
import { cartLines, useCart } from "../lib/useCart.js";

const ShopContext = createContext(null);

/** The shop's shared state: products, bag and the signed-in customer. Every page reads it from here. */
export const useShop = () => useContext(ShopContext);

/** `initialCatalog` is what the server already fetched, so the first page arrives complete (for Google and previews). */
export function ShopProvider({ initialCatalog, children }) {
  const pathname = usePathname();
  const catalog = useResource(shopApi.catalog, { initial: initialCatalog });
  const cart = useCart();
  const account = useResource(shopApi.account, { initialLoading: true });
  // Where to go back to after signing in.
  const [returnTo, setReturnTo] = useState("");
  const customer = account.data?.customer ?? null;
  const products = useMemo(() => catalog.data?.products ?? [], [catalog.data]);
  const items = useMemo(() => groupProducts(products), [products]);
  const count = cartLines(cart.quantities, products).reduce((total, line) => total + line.quantity, 0);

  const { load } = catalog;
  const loadAccount = account.load;
  useMountEffect(() => loadAccount());

  // Staff change products while customers browse, so re-read on each page and on returning to the tab.
  useEffect(() => {
    load();
    window.scrollTo(0, 0);
  }, [load, pathname]);
  useEffect(() => {
    const onReturn = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [load]);

  const setCustomer = useCallback((next) => account.setData({ customer: next }), [account]);

  const value = {
    catalog,
    business: catalog.data?.business,
    maintenance: catalog.data?.maintenance ?? null,
    khqr: catalog.data?.khqr,
    banks: catalog.data?.banks ?? [],
    products,
    items,
    cart,
    count,
    account,
    customer,
    setCustomer,
    returnTo,
    setReturnTo,
  };
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
