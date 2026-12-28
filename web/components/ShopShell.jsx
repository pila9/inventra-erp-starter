"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChatBubble } from "./ChatBubble.jsx";
import { Maintenance } from "./Maintenance.jsx";
import { useShop } from "./ShopProvider.jsx";
import { ShopFooter } from "./ShopFooter.jsx";
import { ShopHeader } from "./ShopHeader.jsx";
import { idFromPath, pathFromHash } from "../lib/routes.js";

/** Header, footer and chat around every page. Also sends old `#hash` links to their new address. */
export function ShopShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const query = useSearchParams();
  const { business, maintenance, khqr, customer, count } = useShop();
  const page = idFromPath(pathname, query.toString());
  const searched = page.startsWith("search/") ? page.slice("search/".length) : "";

  // Links shared before the move look like /shop#product/12 or /shop?signin=connected#account.
  useEffect(() => {
    const target = pathFromHash(window.location.hash);
    if (!target) return;
    const [path, own = ""] = target.split("?");
    const keep = new URLSearchParams(window.location.search);
    new URLSearchParams(own).forEach((value, key) => keep.set(key, value));
    const search = keep.toString();
    router.replace(search ? `${path}?${search}` : path);
  }, [router]);

  // The privacy and data deletion pages stay open: app stores and sign-in providers must be able to read them.
  if (maintenance && page !== "privacy" && page !== "delete-data") {
    return <Maintenance business={business} message={maintenance} />;
  }

  return (
    <>
      <ShopHeader business={business} customer={customer} page={page} searched={searched} count={count} />
      <main className="shop-main">{children}</main>
      {/* The contact page already shows the chat buttons at the top. */}
      <ShopFooter business={business} khqr={khqr} showChat={page !== "contact"} />
      <ChatBubble business={business} />
    </>
  );
}
