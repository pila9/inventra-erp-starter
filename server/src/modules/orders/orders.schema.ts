import { roundMoney } from "../../lib/money.js";
import { isEmail, isRecord, parseLineItems, type Parsed } from "../../lib/validation.js";

export type SalesOrderInput = {
  customer: string;
  email: string | null;
  notes: string | null;
  items: { productId: number; quantity: number }[];
  /** Only the online shop sets this, after checking the customer's session. */
  shopCustomerId?: number;
  /** Only the online shop sets this. The server decides the discount, never the browser. */
  promoCode?: string;
};

export function parseSalesOrder(value: unknown): Parsed<SalesOrderInput> {
  if (!isRecord(value)) return "An order object is required.";
  const { customer, email, notes, items } = value;
  if (typeof customer !== "string" || !customer.trim()) return "Customer name is required.";
  if (customer.trim().length > 120) return "Customer name must be 120 characters or fewer.";
  if (email !== undefined && email !== null && typeof email !== "string") return "Customer email must be text.";
  const cleanEmail = typeof email === "string" ? email.trim() : "";
  if (cleanEmail && !isEmail(cleanEmail)) return "Enter a valid customer email address.";
  if (notes !== undefined && notes !== null && typeof notes !== "string") return "Order notes must be text.";
  const cleanNotes = typeof notes === "string" ? notes.trim() : "";
  if (cleanNotes.length > 500) return "Order notes must be 500 characters or fewer.";
  const parsedItems = parseLineItems(items, "quantity", {
    count: "Add between 1 and 50 order items.",
    shape: "Each order item must be an object.",
    product: "Each order item must reference a valid product.",
    quantity: "Order item quantities must be positive whole numbers.",
    duplicate: "A product may only appear once per order.",
  });
  if (typeof parsedItems === "string") return parsedItems;
  return { customer: customer.trim(), email: cleanEmail || null, notes: cleanNotes || null, items: parsedItems };
}

const maxPaymentTextLength = 300;
const tooLong = `Use ${maxPaymentTextLength} characters or fewer.`;

/** An empty message clears the problem. */
export function parsePaymentIssue(value: unknown): Parsed<{ message: string }> {
  if (!isRecord(value) || typeof value.message !== "string") return "A message is required.";
  const message = value.message.trim();
  return message.length > maxPaymentTextLength ? tooLong : { message };
}

export type RefundInput = { amount: number; note: string; cancelOrder: boolean; restock: boolean };

export function parseRefund(value: unknown): Parsed<RefundInput> {
  if (!isRecord(value)) return "A refund object is required.";
  const { amount, note } = value;
  if (typeof amount !== "number" || !Number.isFinite(amount) || roundMoney(amount) <= 0) {
    return "Enter the amount you sent back.";
  }
  if (typeof note !== "string" || !note.trim()) return "Enter the reason for the refund.";
  if (note.trim().length > maxPaymentTextLength) return tooLong;
  return {
    amount: roundMoney(amount),
    note: note.trim(),
    cancelOrder: value.cancelOrder === true,
    restock: value.restock === true,
  };
}

/** A customer's reason for a refund, or staff's reason for saying no. */
export function parseRefundText(value: unknown): Parsed<{ message: string }> {
  const message = isRecord(value) && typeof value.message === "string" ? value.message.trim() : "";
  if (!message) return "Please write the reason.";
  return message.length > maxPaymentTextLength ? tooLong : { message };
}
