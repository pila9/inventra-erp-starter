import { isEmail, isOneOf, isRecord, type Parsed } from "../../lib/validation.js";
import { parseSalesOrder, type SalesOrderInput } from "../orders/orders.schema.js";
import { maxPromoCodeLength, normalizePromoCode } from "../promos/promos.schema.js";
import { banks } from "../settings/banks.service.js";

/** Public visitors get tighter limits than staff. */
export const maxShopQuantity = 100;
export const maxShopItems = 20;
export const paywayMethod = "ABA PayWay";
export const paymentMethods = ["Cash on delivery", "Bank transfer", "KHQR", paywayMethod, ...banks] as const;

/** The way to pay that the customer chose, as written into the order notes. */
export const paymentMethodOf = (notes: string | null) =>
  paymentMethods.find((method) => notes?.split("\n").includes(`Payment: ${method}`)) ?? "";

const phonePattern = /^[+\d][\d\s-]{5,29}$/;

/**
 * One spelling for each phone number, so "012 345 678" and "+855 12 345 678" are the same account.
 * A number starting with 0 is taken to be Cambodian. Returns "" when it is not a usable number.
 */
export function normalizePhone(value: string) {
  const typed = value.trim();
  if (!phonePattern.test(typed)) return "";
  const digits = typed.replace(/\D/g, "");
  let international = "";
  if (typed.startsWith("+")) international = digits;
  else if (digits.startsWith("00")) international = digits.slice(2);
  else if (digits.startsWith("855")) international = digits;
  else if (digits.startsWith("0")) international = `855${digits.slice(1)}`;
  // "+855 012…" is a common way to write it; the 0 is not part of the number.
  international = international.replace(/^8550/, "855");
  const long = international.startsWith("855") ? 11 : 8;
  return international.length >= long && international.length <= 15 ? `+${international}` : "";
}

/** What a customer may change about themselves. Phone and address may be left empty. */
export function parseProfile(value: unknown): Parsed<{ name: string; phone: string; address: string }> {
  const { name, phone, address } = isRecord(value) ? value : {};
  if (typeof name !== "string" || !name.trim()) return "Your name is required.";
  if (name.trim().length > 120) return "Your name must be 120 characters or fewer.";
  if (typeof phone !== "string" || (phone.trim() && !phonePattern.test(phone.trim()))) {
    return "Enter a phone number we can call.";
  }
  if (typeof address !== "string" || address.trim().length > 300) {
    return "Delivery address must be 300 characters or fewer.";
  }
  return { name: name.trim(), phone: phone.trim(), address: address.trim() };
}

export function parseShopOrder(value: unknown): Parsed<SalesOrderInput> {
  const order = parseSalesOrder(value);
  if (typeof order === "string") return order;
  if (order.items.length > maxShopItems) return `An online order can have up to ${maxShopItems} products.`;
  if (order.items.some((item) => item.quantity > maxShopQuantity)) {
    return `You can order up to ${maxShopQuantity} of each product online. Contact us for larger orders.`;
  }
  const { phone, address, payment } = value as Record<string, unknown>;
  if (typeof phone !== "string" || !phonePattern.test(phone.trim())) return "Enter a phone number we can call.";
  if (typeof address !== "string" || !address.trim()) return "Enter your delivery address.";
  if (address.trim().length > 300) return "Delivery address must be 300 characters or fewer.";
  if (!isOneOf(paymentMethods, payment)) return "Choose how you want to pay.";

  const { promoCode } = value as Record<string, unknown>;
  if (promoCode !== undefined && promoCode !== null && typeof promoCode !== "string")
    return "The promo code must be text.";
  const code = typeof promoCode === "string" ? normalizePromoCode(promoCode) : "";
  if (code.length > maxPromoCodeLength) return "That promo code is not valid. Check it and try again.";

  // Delivery details travel in the order notes, which staff see on the order and the invoice.
  const notes = [
    "Online order",
    `Phone: ${phone.trim()}`,
    `Address: ${address.trim()}`,
    `Payment: ${payment}`,
    order.notes && `Note: ${order.notes}`,
  ]
    .filter(Boolean)
    .join("\n");
  return { ...order, notes, email: order.email?.toLowerCase() ?? null, ...(code && { promoCode: code }) };
}

export const minShopPasswordLength = 8;

type Registration = {
  name: string;
  password: string;
  email: string | null;
  loginPhone: string | null;
  phone: string;
};

export function parseRegistration(value: unknown): Parsed<Registration> {
  const { name, email, phone, password } = isRecord(value) ? value : {};
  if (typeof name !== "string" || !name.trim()) return "Your name is required.";
  if (name.trim().length > 120) return "Your name must be 120 characters or fewer.";
  const typedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const typedPhone = typeof phone === "string" ? phone.trim() : "";
  if (!typedEmail && !typedPhone) return "Enter your phone number or email address.";
  if (typedEmail && !isEmail(typedEmail)) return "Enter a valid email address.";
  const loginPhone = typedEmail ? "" : normalizePhone(typedPhone);
  if (!typedEmail && !loginPhone) return "Enter a valid phone number, for example 012 345 678.";
  if (typeof password !== "string" || password.length < minShopPasswordLength || password.length > 128) {
    return `Password must be between ${minShopPasswordLength} and 128 characters.`;
  }
  return {
    name: name.trim(),
    password,
    email: typedEmail || null,
    loginPhone: loginPhone || null,
    // Also kept as the contact number, so checkout is already filled in.
    phone: loginPhone ? typedPhone : "",
  };
}

export function parsePaymentRef(value: unknown): Parsed<{ paymentRef: string }> {
  const paymentRef = isRecord(value) && typeof value.paymentRef === "string" ? value.paymentRef.trim() : "";
  if (paymentRef.length < 4 || paymentRef.length > 60) {
    return "Enter the transaction number from your bank receipt (4 to 60 characters).";
  }
  return { paymentRef };
}
