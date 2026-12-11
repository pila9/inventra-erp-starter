import { config } from "../config.js";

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

type PaidOrder = { id: number; customer: string; totalAmount: number };

export const paymentMessage = (title: string, order: PaidOrder, paymentRef: string) =>
  [
    title,
    `Order: SO-${String(order.id).padStart(5, "0")}`,
    `Customer: ${order.customer}`,
    `Total: $${order.totalAmount.toFixed(2)}`,
    `Reference: ${paymentRef}`,
  ].join("\n");
