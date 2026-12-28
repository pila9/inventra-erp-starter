import { prisma } from "../../lib/prisma.js";

const listed = 80;
const best = 5;
const shown = 3;

/** Items left in the shop for testing payments must never be named to customers as a best seller. */
const isTestItem = (name: string) => /\btest\b/i.test(name);

/**
 * What the AI may say about the shop's products: only what any visitor can see on the website, with no stock or
 * sales counts. Best sellers are ranked by how many were ordered.
 */
export async function productFacts() {
  let products = await prisma.product.findMany({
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
  products = products.filter((product) => !isTestItem(product.name));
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

const askedBest =
  /\b(best[ -]?sell\w*|top[ -]?(selling|sellers?|products?|items?)|popular|hot (items?|products?)|most (popular|ordered|bought)|best (products?|items?)|gifts?|presents?|recommend\w*|suggest\w*)\b|លក់ដាច់|ពេញនិយម|ណែនាំ|ផលិតផលល្អ/i;
const askedCheap = /\b(cheap\w*|lowest price|low price|affordable|budget|under \$?\d+)\b|ថោក/i;
const askedNew = /\b(new (arrivals?|products?|items?|stuff)|latest (products?|items?)|just arrived)\b|(ផលិតផល|ទំនិញ)ថ្មី/i;
// A problem, an order or a code keeps its own answer.
const somethingElse = /\b(codes?|coupons?|vouchers?|refund|wrong|problem|order|delivery|pay\w*)\b|កូដ|ការបញ្ជាទិញ/i;
// Any mention of products. Only used when nothing else could answer, so the customer sees products, not a form.
const askedProducts = /\b(products?|items?|goods|stuff|selling|sell)\b|ផលិតផល|ទំនិញ|លក់/i;
const khmerText = /[ក-៿]/;

// A type of product the question names, and the shop categories it means.
const categoryWords: [RegExp, string[]][] = [
  [/\b(clothes|clothing|outfits?)\b|សម្លៀកបំពាក់|ខោអាវ/i, ["Clothing", "Dresses"]],
  [/\b(dress(es)?|gowns?)\b|រ៉ូប/i, ["Dresses"]],
  [/\b(shoes?|heels|sandals?|sneakers?)\b|ស្បែកជើង/i, ["Shoes"]],
  [/\b(skin ?care|cosmetics?)\b|ថែរក្សាស្បែក|ថែស្បែក/i, ["Skincare"]],
  [/\b(accessor\w*|bags?|jewell?ery)\b|កាបូប|គ្រឿងអលង្ការ/i, ["Accessories"]],
];

/**
 * The answer to "what are your best sellers / what do you recommend / what is new?", from the shop's own list, with
 * no AI: always in the customer's language, never a test item, never a sold out product. Null for other questions
 * or when there is nothing to show, so the usual answers take over. The products come back for the links.
 */
export async function productAnswer(question: string, loose = false) {
  const wantsNew = askedNew.test(question);
  const wantsCheap = !wantsNew && askedCheap.test(question);
  const asked = wantsNew || wantsCheap || askedBest.test(question) || (loose && askedProducts.test(question));
  if (!asked || somethingElse.test(question)) return null;
  const categories = categoryWords.flatMap(([words, names]) => (words.test(question) ? names : []));
  const inShop = (
    await prisma.product.findMany({
      where: {
        category: "Finished Good",
        shopCategory: categories.length ? { in: categories } : { not: "" },
        stock: { gt: 0 },
      },
      select: { id: true, name: true, unitPrice: true },
      orderBy: { id: "desc" },
    })
  ).filter((product) => !isTestItem(product.name));
  // Sizes and colors are separate products with one name: name each only once.
  const oneEach = (products: typeof inShop) => [
    ...new Map(products.map((product) => [product.name, product])).values(),
  ];
  let picks = oneEach(inShop).slice(0, shown);
  if (wantsCheap) picks = oneEach([...inShop].sort((a, b) => a.unitPrice - b.unitPrice)).slice(0, shown);
  else if (!wantsNew) {
    const sold = await prisma.salesOrderItem.groupBy({
      by: ["productId"],
      where: { productId: { in: inShop.map((product) => product.id) }, order: { status: { not: "CANCELLED" } } },
      _sum: { quantity: true },
    });
    const byId = new Map(inShop.map((product) => [product.id, product]));
    const byName = new Map<string, { product: (typeof inShop)[number]; quantity: number }>();
    for (const row of sold) {
      const product = byId.get(row.productId);
      if (!product) continue;
      const total = (byName.get(product.name)?.quantity ?? 0) + (row._sum.quantity ?? 0);
      byName.set(product.name, { product, quantity: total });
    }
    const top = [...byName.values()]
      .sort((a, b) => b.quantity - a.quantity || b.product.id - a.product.id)
      .slice(0, shown);
    if (top.length) picks = top.map((row) => row.product);
  }
  if (!picks.length) return null;
  const list = picks
    .map((product, index) => `${index + 1}. ${product.name} ($${product.unitPrice.toFixed(2)})`)
    .join(" ");
  const khmer = khmerText.test(question);
  const intro = wantsNew
    ? khmer
      ? "ផលិតផលថ្មីរបស់យើង៖"
      : "Our newest products:"
    : wantsCheap
      ? khmer
        ? "ផលិតផលតម្លៃសមរម្យបំផុតរបស់យើង៖"
        : "Our lowest prices:"
      : khmer
        ? "ផលិតផលលក់ដាច់បំផុតរបស់យើង៖"
        : "Our best sellers:";
  return {
    reply: `${intro} ${list}`,
    products: picks.map((product) => ({ id: product.id, name: product.name, price: product.unitPrice })),
  };
}
