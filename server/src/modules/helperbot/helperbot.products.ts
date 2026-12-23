import { prisma } from "../../lib/prisma.js";

const listed = 80;
const best = 5;

/**
 * What the AI may say about the shop's products: only what any visitor can see on the website, with no stock or
 * sales counts. Best sellers are ranked by how many were ordered.
 */
export async function productFacts() {
  const products = await prisma.product.findMany({
    where: { category: "Finished Good", shopCategory: { not: "" } },
    select: {
      id: true,
      name: true,
      shopCategory: true,
      unitPrice: true,
      stock: true,
      size: true,
      color: true,
      description: true,
    },
    orderBy: { name: "asc" },
  });
  if (!products.length) return "Products: none are listed in the shop right now.";

  const sold = await prisma.salesOrderItem.groupBy({
    by: ["productId"],
    where: { productId: { in: products.map((product) => product.id) }, order: { status: { not: "CANCELLED" } } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: best,
  });
  const names = new Map(products.map((product) => [product.id, product.name]));
  const top = sold.map((row, index) => `${index + 1}. ${names.get(row.productId)}`).join("; ");

  const lines = products
    .slice(0, listed)
    .map((product) =>
      [
        `- ${product.name}`,
        product.shopCategory,
        `$${product.unitPrice.toFixed(2)}`,
        product.stock > 0 ? "in stock" : "sold out",
        product.size && `size ${product.size}`,
        product.color && `color ${product.color}`,
        product.description.replace(/\s+/g, " ").slice(0, 100),
      ]
        .filter(Boolean)
        .join(" | "),
    );
  return [
    top ? `Best sellers (most ordered first): ${top}` : "Best sellers: not known yet, so do not name any.",
    "Products in the shop:",
    ...lines,
  ].join("\n");
}

export type NamedProduct = { id: number; name: string; price: number };

/**
 * The shop products an answer names, in the order it names them (at most 3), so the customer can be given a link to
 * each. Looked up here from the real list: the AI never writes a link itself.
 */
export async function namedProducts(reply: string): Promise<NamedProduct[]> {
  const products = await prisma.product.findMany({
    where: { category: "Finished Good", shopCategory: { not: "" } },
    select: { id: true, name: true, unitPrice: true },
  });
  let text = reply.toLowerCase();
  const found: (NamedProduct & { at: number })[] = [];
  // Longest names first, so "Rose Tea Balm" is not also counted as "Rose Tea".
  for (const product of products.sort((a, b) => b.name.length - a.name.length)) {
    const name = product.name.trim().toLowerCase();
    const at = name ? text.indexOf(name) : -1;
    if (at < 0) continue;
    text = text.slice(0, at) + " ".repeat(name.length) + text.slice(at + name.length);
    found.push({ id: product.id, name: product.name, price: product.unitPrice, at });
  }
  return found
    .sort((a, b) => a.at - b.at)
    .slice(0, 3)
    .map(({ id, name, price }) => ({ id, name, price }));
}
