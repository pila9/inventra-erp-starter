import { useEffect, useState } from "react";
import { useMountEffect } from "../hooks/useMountEffect.js";
import { useResource } from "../hooks/useResource.js";
import { AccountPage } from "./AccountPage.jsx";
import { CartPage } from "./CartPage.jsx";
import { groupProducts } from "./catalog.js";
import { CatalogPage } from "./CatalogPage.jsx";
import { ChatBubble } from "./ChatBubble.jsx";
import { ContactPage } from "./ContactPage.jsx";
import { HomePage } from "./HomePage.jsx";
import { DeleteDataPage, PrivacyPage } from "./PolicyPages.jsx";
import { ProductPage } from "./ProductPage.jsx";
import { shopApi } from "./shopApi.js";
import { ShopFooter } from "./ShopFooter.jsx";
import { ShopHeader } from "./ShopHeader.jsx";
import { cartLines, useCart } from "./useCart.js";

const pageFromHash = () => decodeURIComponent(window.location.hash.slice(1)) || "home";

export function ShopApp() {
  const [page, setPage] = useState(pageFromHash);
  const catalog = useResource(shopApi.catalog, { initialLoading: true });
  const cart = useCart();
  const account = useResource(shopApi.account, { initialLoading: true });
  const customer = account.data?.customer ?? null;
  // Where to go back to after signing in.
  const [returnTo, setReturnTo] = useState("");
  const business = catalog.data?.business;
  const khqr = catalog.data?.khqr;
  const banks = catalog.data?.banks ?? [];
  const products = catalog.data?.products ?? [];
  const count = cartLines(cart.quantities, products).reduce((total, line) => total + line.quantity, 0);

  const { load } = catalog;
  useMountEffect(() => {
    load();
    account.load();
  });

  function askToSignIn() {
    setReturnTo(page);
    window.location.hash = "account";
  }

  function signedIn(next) {
    account.setData({ customer: next });
    if (returnTo) window.location.hash = returnTo;
    setReturnTo("");
  }

  async function signOut() {
    await shopApi.logout();
    cart.clear();
    account.setData({ customer: null });
  }

  // Staff change products while customers browse, so re-read on each page and on returning to the tab.
  useEffect(() => {
    const onHashChange = () => {
      setPage(pageFromHash());
      window.scrollTo(0, 0);
      load();
    };
    const onReturn = () => {
      if (document.visibilityState === "visible") load();
    };
    window.addEventListener("hashchange", onHashChange);
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [load]);

  useEffect(() => {
    if (business) document.title = `${business.name} · Online shop`;
  }, [business]);

  const items = groupProducts(products);
  const [view, argument = ""] = page.split("/");
  // Everything after "search/", so a search may contain a slash.
  const searched = view === "search" ? page.slice("search/".length) : "";

  function content() {
    if (view === "account" || view === "bag") {
      if (account.loading) return <p className="empty-state">Loading…</p>;
      if (view === "account" || !customer) {
        const afterSignIn = view === "bag" ? (next) => account.setData({ customer: next }) : signedIn;
        return (
          <AccountPage
            social={catalog.data?.social}
            business={business}
            banks={banks}
            customer={customer}
            khqr={khqr}
            onSignedIn={afterSignIn}
            onUpdated={(next) => account.setData({ customer: next })}
            onSignOut={signOut}
          />
        );
      }
      const keepDetails = (details) => account.setData({ customer: { ...customer, ...details } });
      return (
        <CartPage
          products={products}
          cart={cart}
          customer={customer}
          khqr={khqr}
          banks={banks}
          payway={catalog.data?.payway}
          onPlaced={keepDetails}
        />
      );
    }
    if (view === "contact") return <ContactPage business={business} />;
    if (view === "privacy") return <PrivacyPage business={business} />;
    if (view === "delete-data") return <DeleteDataPage business={business} />;
    // A failed refresh keeps showing the products already loaded.
    if (catalog.error && !catalog.data) {
      return (
        <p className="shop-error" role="alert">
          {catalog.error}{" "}
          <button className="link-button" type="button" onClick={() => catalog.load()}>
            Try again
          </button>
        </p>
      );
    }
    if (!catalog.data) return <p className="empty-state">Loading…</p>;
    if (view === "shop") return <CatalogPage key={argument} items={items} section={argument} />;
    if (view === "search") return <CatalogPage key={page} items={items} section="" query={searched} />;
    if (view === "product") {
      const item = items.find((candidate) => candidate.variants.some((variant) => variant.id === Number(argument)));
      if (!item) return <CatalogPage items={items} section="" />;
      const related = items.filter((other) => other.category === item.category && other.id !== item.id).slice(0, 4);
      return (
        <ProductPage
          key={item.id}
          item={item}
          related={related}
          cart={cart}
          signedIn={Boolean(customer)}
          onSignIn={askToSignIn}
        />
      );
    }
    return <HomePage items={items} slides={catalog.data.slides ?? []} khqr={khqr} />;
  }

  return (
    <>
      <ShopHeader business={business} khqr={khqr} customer={customer} page={page} searched={searched} count={count} />
      <main className="shop-main">{content()}</main>
      {/* The contact page already shows the chat buttons at the top. */}
      <ShopFooter business={business} khqr={khqr} showChat={view !== "contact"} />
      <ChatBubble business={business} />
    </>
  );
}
