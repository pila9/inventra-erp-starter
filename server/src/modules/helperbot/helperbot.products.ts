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
