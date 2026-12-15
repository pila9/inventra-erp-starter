import { roundMoney } from "../../lib/money.js";
import { isOneOf, isRecord, maxDatabaseInteger, type Parsed } from "../../lib/validation.js";

export const promoTypes = ["PERCENT", "FIXED"] as const;
export type PromoType = (typeof promoTypes)[number];

export const maxPromoCodeLength = 30;
const maxMoney = 100_000;
const codePattern = /^[A-Z0-9][A-Z0-9_-]*$/;

/** One spelling for each code, so "save10" and " SAVE10 " are the same. */
export const normalizePromoCode = (value: string) => value.trim().toUpperCase();

export type PromoInput = {
  code: string;
  description: string;
  type: PromoType;
  value: number;
  minOrderAmount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  maxUses: number | null;
  oncePerCustomer: boolean;
  active: boolean;
};

function optionalDate(value: unknown): Date | null | undefined {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Staff create and edit codes with this. On an edit the code itself is ignored by the service. */
export function parsePromo(value: unknown): Parsed<PromoInput> {
  if (!isRecord(value)) return "A promo code object is required.";
  const { code, description, type, minOrderAmount, maxUses, oncePerCustomer, active } = value;
  const typedCode = typeof code === "string" ? normalizePromoCode(code) : "";
  if (!typedCode) return "Enter the promo code customers will type.";
  if (typedCode.length > maxPromoCodeLength || !codePattern.test(typedCode)) {
    return `A promo code uses letters, numbers, - or _ only, up to ${maxPromoCodeLength} characters.`;
  }
  if (description !== undefined && typeof description !== "string") return "The note must be text.";
  if (typeof description === "string" && description.trim().length > 200) {
    return "The note must be 200 characters or fewer.";
  }
  if (!isOneOf(promoTypes, type)) return "Choose a percent or a dollar discount.";
  const amount = typeof value.value === "number" ? value.value : Number.NaN;
  if (!Number.isFinite(amount) || amount <= 0) return "Enter how much the discount is.";
  if (type === "PERCENT" && amount > 100) return "A percent discount cannot be more than 100.";
  if (type === "FIXED" && amount > maxMoney) return "That discount amount is too large.";
  const minimum = minOrderAmount === undefined || minOrderAmount === null || minOrderAmount === "" ? 0 : minOrderAmount;
  if (typeof minimum !== "number" || !Number.isFinite(minimum) || minimum < 0 || minimum > maxMoney) {
    return "The minimum order must be zero or more.";
  }
  const startsAt = optionalDate(value.startsAt);
  const endsAt = optionalDate(value.endsAt);
  if (startsAt === undefined) return "Enter a valid start date.";
  if (endsAt === undefined) return "Enter a valid end date.";
  if (startsAt && endsAt && endsAt <= startsAt) return "The end date must be after the start date.";
  const limit = maxUses === undefined || maxUses === null || maxUses === "" ? null : maxUses;
  if (
    limit !== null &&
    (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > maxDatabaseInteger)
  ) {
    return "Maximum uses must be a whole number, 1 or more. Leave it empty for no limit.";
  }
  return {
    code: typedCode,
    description: typeof description === "string" ? description.trim() : "",
    type,
    value: type === "PERCENT" ? amount : roundMoney(amount),
    minOrderAmount: roundMoney(minimum),
    startsAt,
    endsAt,
    maxUses: limit,
    oncePerCustomer: oncePerCustomer === true,
    active: active !== false,
  };
}
