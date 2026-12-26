import { groupProducts } from "../lib/catalog.js";
import { getCatalog, siteOrigin } from "../lib/serverApi.js";

export default async function sitemap() {
  const origin = await siteOrigin();
  const catalog = await getCatalog();
  const items = catalog ? groupProducts(catalog.products) : [];
  const sections = [...new Set(items.map((item) => item.category))];
  const pages = ["/shop", "/shop/all", "/shop/contact", "/shop/privacy", "/shop/delete-data"];
  return [
    ...pages.map((path) => ({ url: `${origin}${path}` })),
    ...sections.map((section) => ({ url: `${origin}/shop/${encodeURIComponent(section)}` })),
    ...items.map((item) => ({ url: `${origin}/shop/p/${item.id}` })),
  ];
}
