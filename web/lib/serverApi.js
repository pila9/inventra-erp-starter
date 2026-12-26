import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { connection } from "next/server";
import { groupProducts } from "./catalog.js";

/**
 * Where the shop's API lives, for fetches made on the server.
 * API_ORIGIN wins when set. On your computer the API is on API_PORT. On Vercel it is the same address the visitor used.
 */
export async function apiOrigin() {
  if (process.env.API_ORIGIN) return process.env.API_ORIGIN.replace(/\/$/, "");
  if (process.env.NODE_ENV !== "production") return `http://localhost:${process.env.API_PORT || "3001"}`;
  return siteOrigin();
}

/** The public address of this website, taken from the request (works on previews and on the live domain). */
export async function siteOrigin() {
  if (process.env.SITE_ORIGIN) return process.env.SITE_ORIGIN.replace(/\/$/, "");
  const list = await headers();
  const host = list.get("x-forwarded-host") || list.get("host") || "localhost:3000";
  const protocol = list.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${protocol.split(",")[0]}://${host}`;
}

/** The shop catalog (GET /api/shop), fetched once per request. Null if the API is not answering. */
export const getCatalog = cache(async () => {
  // The shop is always built per visit (prices and stock change), never frozen at build time.
  await connection();
  try {
    const response = await fetch(`${await apiOrigin()}/api/shop`, { cache: "no-store" });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
});

/** The shop item (all colors and sizes) that contains product `id`, or null. */
export async function getItem(id) {
  const catalog = await getCatalog();
  if (!catalog) return null;
  const items = groupProducts(catalog.products);
  const item = items.find((candidate) => candidate.variants.some((variant) => variant.id === Number(id)));
  return item ? { item, business: catalog.business } : null;
}
