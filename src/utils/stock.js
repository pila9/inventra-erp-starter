export function stockStatus(product) {
  if (product.stock <= 0) return { label: "Out of stock", className: "out" };
  if (product.stock <= product.lowStockThreshold) return { label: "Low stock", className: "low" };
  return { label: "In stock", className: "good" };
}
