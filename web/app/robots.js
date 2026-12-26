import { siteOrigin } from "../lib/serverApi.js";

export default async function robots() {
  const origin = await siteOrigin();
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/shop/bag", "/shop/account", "/shop/search"] },
    sitemap: `${origin}/sitemap.xml`,
  };
}
