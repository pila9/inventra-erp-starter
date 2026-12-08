/** A validator returns the cleaned value, or a message describing what is wrong. */
export type Parsed<T> = T | string;

export const maxDatabaseInteger = 2_147_483_647;
export const maxEmailLength = 254;
export const maxLineItems = 50;
export const passwordLength = { min: 12, max: 128 };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Expects an already trimmed address. */
export function isEmail(value: string): boolean {
  return value.length <= maxEmailLength && emailPattern.test(value);
}

export function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (options as readonly string[]).includes(value);
}

export function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1;
}

/** A whole number from 1 up to the largest value the database column can hold. */
export function isQuantity(value: unknown): value is number {
  return isPositiveInteger(value) && value <= maxDatabaseInteger;
}

export function isValidPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= passwordLength.min && value.length <= passwordLength.max;
}

/**
 * Validates the `[{ productId, <quantityField> }]` arrays used by sales and production orders.
 * Each product may appear only once.
 */
export function parseLineItems<Field extends string>(
  items: unknown,
  quantityField: Field,
  messages: { count: string; shape: string; product: string; quantity: string; duplicate: string },
): Parsed<({ productId: number } & Record<Field, number>)[]> {
  if (!Array.isArray(items) || items.length < 1 || items.length > maxLineItems) return messages.count;
  const seen = new Set<number>();
  const parsed: ({ productId: number } & Record<Field, number>)[] = [];
  for (const item of items) {
    if (!isRecord(item)) return messages.shape;
    const { productId } = item;
    const quantity = item[quantityField];
    if (!isPositiveInteger(productId)) return messages.product;
    if (!isQuantity(quantity)) return messages.quantity;
    if (seen.has(productId)) return messages.duplicate;
    seen.add(productId);
    parsed.push({ productId, [quantityField]: quantity } as { productId: number } & Record<Field, number>);
  }
  return parsed;
}
