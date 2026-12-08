import { isOneOf, isRecord, type Parsed } from "../../lib/validation.js";

/** Keep in sync with `shopSections` in `src/constants/labels.js`. */
export const shopSections = ["", "Dresses", "Clothing", "Shoes", "Skincare", "Accessories"] as const;
/** About 220 KB of picture; the browser shrinks photos before sending them. */
export const maxImageLength = 300_000;

export type ProductInput = {
  name: string;
  sku: string;
  category: string;
  incoming: number;
  stock: number;
  unitPrice: number;
  lowStockThreshold: number;
  shopCategory?: string;
  size?: string;
  color?: string;
  description?: string;
};

export function parseProduct(value: unknown): Parsed<ProductInput> {
  if (!isRecord(value)) return "A product object is required.";
  const { name, sku, category, incoming, stock, unitPrice, lowStockThreshold } = value;
  if (typeof name !== "string" || !name.trim()) return "Product name is required.";
  if (typeof sku !== "string" || !sku.trim()) return "SKU is required.";
  if (typeof category !== "string" || !category.trim()) return "Category is required.";

  const numbers = {
    incoming: incoming ?? 0,
    stock: stock ?? 0,
    unitPrice,
    lowStockThreshold: lowStockThreshold ?? 5,
  };
  for (const [field, number] of Object.entries(numbers)) {
    if (typeof number !== "number" || !Number.isFinite(number) || number < 0) {
      return `${field} must be a non-negative number.`;
    }
    if (field !== "unitPrice" && !Number.isInteger(number)) return `${field} must be a whole number.`;
  }
  if (name.trim().length > 120) return "Product name must be 120 characters or fewer.";
  if (sku.trim().length > 40) return "SKU must be 40 characters or fewer.";
  if (category.trim().length > 80) return "Category must be 80 characters or fewer.";
  // Shop details are optional; leaving one out keeps its current value.
  const { shopCategory, size, color, description } = value;
  if (shopCategory !== undefined && !isOneOf(shopSections, shopCategory)) return "Choose a valid shop section.";
  if (size !== undefined && (typeof size !== "string" || size.trim().length > 20)) {
    return "Size must be 20 characters or fewer.";
  }
  if (color !== undefined && (typeof color !== "string" || color.trim().length > 30)) {
    return "Color must be 30 characters or fewer.";
  }
  if (description !== undefined && (typeof description !== "string" || description.trim().length > 2000)) {
    return "Description must be 2,000 characters or fewer.";
  }
  return {
    ...(shopCategory === undefined ? {} : { shopCategory }),
    ...(size === undefined ? {} : { size: (size as string).trim() }),
    ...(color === undefined ? {} : { color: (color as string).trim() }),
    ...(description === undefined ? {} : { description: (description as string).trim() }),
    name: name.trim(),
    sku: sku.trim(),
    category: category.trim(),
    incoming: numbers.incoming as number,
    stock: numbers.stock as number,
    unitPrice: numbers.unitPrice as number,
    lowStockThreshold: numbers.lowStockThreshold as number,
  };
}

export function parseProductImage(value: unknown): Parsed<{ data: string }> {
  const data = isRecord(value) ? value.data : undefined;
  if (typeof data !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    return "Choose a JPG, PNG or WebP photo.";
  }
  if (data.length > maxImageLength) return "That photo is too large.";
  return { data };
}
