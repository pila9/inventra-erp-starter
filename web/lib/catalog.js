const sizeOrder = ["XXS", "XS", "S", "M", "L", "XL", "XXL"];

const bySize = (a, b) => {
  const [x, y] = [sizeOrder.indexOf(a.size.toUpperCase()), sizeOrder.indexOf(b.size.toUpperCase())];
  return x !== -1 && y !== -1 ? x - y : a.size.localeCompare(b.size, undefined, { numeric: true });
};

/** Products that share a name and section are one shop item with several colors and sizes. */
export function groupProducts(products) {
  const groups = new Map();
  for (const product of products) {
    const key = `${product.shopCategory}|${product.name.trim().toLowerCase()}`;
    groups.set(key, [...(groups.get(key) ?? []), product]);
  }
  return [...groups.values()].map((variants) => {
    variants.sort(bySize);
    const first = variants.find((variant) => variant.available) ?? variants[0];
    return {
      id: Math.min(...variants.map((variant) => variant.id)),
      newest: Math.max(...variants.map((variant) => variant.id)),
      name: first.name,
      category: first.shopCategory,
      price: Math.min(...variants.map((variant) => variant.unitPrice)),
      hasPriceRange: new Set(variants.map((variant) => variant.unitPrice)).size > 1,
      imageUrl: variants.find((variant) => variant.imageUrl)?.imageUrl ?? null,
      description: variants.find((variant) => variant.description)?.description ?? "",
      available: variants.some((variant) => variant.available),
      // In the order staff added them. Empty when no product of this item has a color.
      colors: variants.some((variant) => variant.color)
        ? [...new Set(variants.toSorted((a, b) => a.id - b.id).map((variant) => variant.color))]
        : [],
      sizes: [...new Set(variants.map((variant) => variant.size).filter(Boolean))],
      variants,
    };
  });
}
