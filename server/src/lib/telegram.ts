import { config } from "../config.js";

/**
 * Calls a Telegram bot method. Returns Telegram's answer, or null when it failed. Never throws. Only the kind of
 * error is logged, because the address holds the bot token.
 */
export async function telegramCall<T = unknown>(token: string, method: string, payload: object = {}) {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5_000),
    });
    const body = (await response.json().catch(() => null)) as { ok?: boolean; result?: T } | null;
    if (!response.ok || !body?.ok) {
      console.error(`Telegram refused ${method}: HTTP`, response.status);
      return null;
    }
    return { result: body.result as T };
  } catch (error) {
    console.error("Telegram is not answering:", error instanceof Error ? error.name : "unknown error");
    return null;
  }
}

/**
 * Sends a message to the shop owner's Telegram. Does nothing when Telegram is not set up, and never throws:
 * a payment must not fail because Telegram is down. Await it, as serverless stops work after the response.
 */
export async function notifyOwner(text: string) {
  const telegram = config.telegram;
  if (!telegram) return false;
  try {
    const response = await fetch(`https://api.telegram.org/bot${telegram.botToken}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: telegram.chatId, text }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) console.error("Telegram refused the message: HTTP", response.status);
    return response.ok;
  } catch (error) {
    // Only the kind of error: the address holds the bot token.
    console.error("Telegram is not answering:", error instanceof Error ? error.name : "unknown error");
    return false;
  }
}

type NewOrder = {
  id: number;
  customer: string;
  totalAmount: number;
  /** What a promo code took off. totalAmount is already the lower price. */
  discountCode?: string;
  discountAmount?: number;
  items: { productName: string; quantity: number }[];
};
type Delivery = { phone: string; address: string; payment: string; note: string };

const orderNumber = (id: number) => `SO-${String(id).padStart(5, "0")}`;

/** A link that opens admin on just this order. Empty on a developer's computer. */
const orderLink = (id: number) =>
  config.adminUrl && `👉 Open this order: ${config.adminUrl}?order=${orderNumber(id)}#orders`;

export function newOrderMessage(order: NewOrder, { phone, address, payment, note }: Delivery) {
  return [
    "🛒 New order",
    `Order: ${orderNumber(order.id)}`,
    ...order.items.map((item) => `• ${item.quantity} × ${item.productName}`),
    order.discountCode && `Promo code: ${order.discountCode} (-$${(order.discountAmount ?? 0).toFixed(2)})`,
    `Total: $${order.totalAmount.toFixed(2)}`,
    `Pays by: ${payment}`,
    `Customer: ${order.customer}`,
    `Phone: ${phone}`,
    `Address: ${address}`,
    note && `Note: ${note}`,
    orderLink(order.id),
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 4000); // Telegram refuses longer messages.
}

type PaidOrder = { id: number; customer: string; totalAmount: number };

export const paymentMessage = (title: string, order: PaidOrder, paymentRef: string) =>
  [
    title,
    `Order: ${orderNumber(order.id)}`,
    `Customer: ${order.customer}`,
    `Total: $${order.totalAmount.toFixed(2)}`,
    `Reference: ${paymentRef}`,
    orderLink(order.id),
  ]
    .filter(Boolean)
    .join("\n");

type NewMessage = {
  id: number;
  requester: string;
  email: string;
  phone: string;
  telegram: string;
  subject: string;
  description: string;
};

/** Tells the owner a customer wrote to Support, and how to answer them. */
export function supportMessage(ticket: NewMessage) {
  return [
    "💬 New support message",
    `From: ${ticket.requester}`,
    ticket.phone && `Phone: ${ticket.phone}`,
    ticket.telegram && `Telegram: ${ticket.telegram}`,
    ticket.email && `Email: ${ticket.email}`,
    `Message: ${ticket.description}`.slice(0, 600),
    config.adminUrl && `👉 Open Support: ${config.adminUrl}#support`,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 4000);
}
