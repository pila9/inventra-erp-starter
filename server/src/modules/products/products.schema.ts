import { isRecord, type Parsed } from "../../lib/validation.js";

export type ProductInput = {
  name: string;
  sku: string;
  category: string;
  incoming: number;
  stock: number;
  unitPrice: number;
  lowStockThreshold: number;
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
  return {
    name: name.trim(),
    sku: sku.trim(),
    category: category.trim(),
    incoming: numbers.incoming as number,
    stock: numbers.stock as number,
    unitPrice: numbers.unitPrice as number,
    lowStockThreshold: numbers.lowStockThreshold as number,
  };
}
