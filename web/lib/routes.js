/**
 * The shop's page addresses. A page "id" is the short name the shop always used (and the old `#hash` links):
 * home, shop, shop/Dresses, product/12, search/red dress, account, bag, contact, privacy, delete-data.
 */
const own = ["account", "bag", "contact", "privacy", "delete-data"];

/** The real address (path, plus ?q= for a search) for a page id. */
export function hrefFor(id) {
  const [view, ...rest] = String(id || "home").split("/");
  const argument = rest.join("/");
  if (view === "shop") return argument ? `/shop/${encodeURIComponent(argument)}` : "/shop/all";
  if (view === "product" && argument) return `/shop/p/${encodeURIComponent(argument)}`;
  if (view === "search") return argument ? `/shop/search?q=${encodeURIComponent(argument)}` : "/shop/all";
  if (own.includes(view)) return `/shop/${view}`;
  return "/shop";
}

/** The page id for an address, used to mark the current page in the menu. */
export function idFromPath(pathname, query = "") {
  const parts = pathname.split("/").filter(Boolean).map(decodeURIComponent);
  if (parts[0] !== "shop" || parts.length === 1) return "home";
  if (parts[1] === "all") return "shop";
  if (parts[1] === "p") return `product/${parts[2] ?? ""}`;
  if (parts[1] === "search") return `search/${new URLSearchParams(query).get("q") ?? ""}`;
  if (own.includes(parts[1])) return parts[1];
  return `shop/${parts[1]}`;
}

/** The new address for an old link such as `#shop/Dresses`, or null when the link is not an old one. */
export function pathFromHash(hash) {
  const id = decodeURIComponent((hash || "").replace(/^#/, ""));
  return id ? hrefFor(id) : null;
}

export const absoluteHref = (origin, id) => `${origin}${hrefFor(id)}`;
