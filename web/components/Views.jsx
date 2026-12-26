"use client";

import { useRouter } from "next/navigation";
import { AccountPage } from "./AccountPage.jsx";
import { CartPage } from "./CartPage.jsx";
import { CatalogPage } from "./CatalogPage.jsx";
import { ContactPage } from "./ContactPage.jsx";
import { HomePage } from "./HomePage.jsx";
import { DeleteDataPage, PrivacyPage } from "./PolicyPages.jsx";
import { ProductPage } from "./ProductPage.jsx";
import { useShop } from "./ShopProvider.jsx";
import { shopApi } from "../lib/shopApi.js";

/** Shown while the products load, or when they could not be loaded and none are on screen yet. */
function Waiting({ children }) {
  const { catalog } = useShop();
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
  return children;
}

export function HomeView() {
  const { items, khqr, catalog } = useShop();
  return (
    <Waiting>
      <HomePage items={items} slides={catalog.data?.slides ?? []} khqr={khqr} />
    </Waiting>
  );
}

export function CatalogView({ section = "", query = "" }) {
  const { items } = useShop();
  return (
    <Waiting>
      <CatalogPage key={`${section}|${query}`} items={items} section={section} query={query} />
    </Waiting>
  );
}

export function ProductView({ id }) {
  const router = useRouter();
  const { items, cart, customer, setReturnTo } = useShop();
  const item = items.find((candidate) => candidate.variants.some((variant) => variant.id === Number(id)));
  const related = item
    ? items.filter((other) => other.category === item.category && other.id !== item.id).slice(0, 4)
    : [];

  function askToSignIn() {
    setReturnTo(window.location.pathname);
    router.push("/shop/account");
  }

  return (
    <Waiting>
      {item ? (
        <ProductPage
          key={item.id}
          item={item}
          related={related}
          cart={cart}
          signedIn={Boolean(customer)}
          onSignIn={askToSignIn}
        />
      ) : (
        <CatalogPage items={items} section="" />
      )}
    </Waiting>
  );
}

function signInProps(shop) {
  return {
    social: shop.catalog.data?.social,
    business: shop.business,
    banks: shop.banks,
    customer: shop.customer,
    khqr: shop.khqr,
    onUpdated: shop.setCustomer,
    onSignOut: async () => {
      await shopApi.logout();
      shop.cart.clear();
      shop.setCustomer(null);
    },
  };
}

export function AccountView() {
  const router = useRouter();
  const shop = useShop();
  if (shop.account.loading) return <p className="empty-state">Loading…</p>;
  function signedIn(next) {
    shop.setCustomer(next);
    if (shop.returnTo) router.push(shop.returnTo);
    shop.setReturnTo("");
  }
  return <AccountPage {...signInProps(shop)} onSignedIn={signedIn} />;
}

export function BagView() {
  const shop = useShop();
  if (shop.account.loading) return <p className="empty-state">Loading…</p>;
  if (!shop.customer) return <AccountPage {...signInProps(shop)} onSignedIn={shop.setCustomer} />;
  const keepDetails = (details) => shop.setCustomer({ ...shop.customer, ...details });
  return (
    <CartPage
      products={shop.products}
      cart={shop.cart}
      customer={shop.customer}
      khqr={shop.khqr}
      banks={shop.banks}
      payway={shop.catalog.data?.payway}
      onPlaced={keepDetails}
    />
  );
}

export const ContactView = () => <ContactPage business={useShop().business} />;
export const PrivacyView = () => <PrivacyPage business={useShop().business} />;
export const DeleteDataView = () => <DeleteDataPage business={useShop().business} />;
