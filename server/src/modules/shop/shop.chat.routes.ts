import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { enforceRateLimit } from "../../lib/rateLimit.js";
import { route } from "../../lib/route.js";
import { notifyOwner } from "../../lib/telegram.js";
import { isRecord } from "../../lib/validation.js";
import { answerWebQuestion, type ChatLine } from "../helperbot/helperbot.service.js";
import { findShopCustomer } from "./shop.session.js";

/** The website chat. PUBLIC, so it is limited per visitor, and the AI also has a daily limit for everyone. */
export const shopChatRouter = Router();

const maxQuestion = 500;
const maxHistory = 6;

/** The question and the last few chat lines, or a message saying what is wrong. */
export function parseChat(value: unknown): string | { question: string; history: ChatLine[] } {
  if (!isRecord(value)) return "Write your question.";
  const question = typeof value.message === "string" ? value.message.trim() : "";
  if (!question) return "Write your question.";
  if (question.length > maxQuestion) return `Please keep your question under ${maxQuestion} letters.`;
  const lines = Array.isArray(value.history) ? value.history.slice(-maxHistory) : [];
  const history: ChatLine[] = [];
  for (const line of lines) {
    if (!isRecord(line) || (line.from !== "customer" && line.from !== "helper") || typeof line.text !== "string") {
      return "The chat history is not valid.";
    }
    history.push({ from: line.from, text: line.text.trim().slice(0, 600) });
  }
  return { question, history };
}

shopChatRouter.post(
  "/",
  route(async (request, response) => {
    enforceRateLimit(
      response,
      `shop-chat:${request.ip || "unknown"}`,
      "You are sending messages too fast. Try again in a few minutes.",
      30,
    );
    const parsed = parseChat(request.body);
    if (typeof parsed === "string") throw new HttpError(400, parsed);
    const customer = await findShopCustomer(request);
    const answer = await answerWebQuestion(parsed.question, parsed.history, Boolean(customer));
    const { reply, needsOwner, byAi } = answer;
    if (needsOwner) {
      const from = customer
        ? [customer.name, customer.phone, customer.email].filter(Boolean).join(", ")
        : "a visitor who is not signed in";
      await notifyOwner(
        ["💬 Website chat: please check this", `From: ${from}`, `Question: ${parsed.question}`, `Chat answer: ${reply}`]
          .join("\n")
          .slice(0, 3500),
      );
    }
    // Like the Telegram bot: the owner sees what the AI said to a customer, so a wrong answer is caught early.
    if (reply && byAi) {
      await notifyOwner(
        ["🤖 Website chat: the AI answered (please check it)", `Question: ${parsed.question}`, `AI answer: ${reply}`]
          .join("\n")
          .slice(0, 3500),
      );
    }
    response.json({
      reply,
      // Always false: the chat never asks for contact details. Kept for apps already installed.
      handoff: false,
      products: "products" in answer ? answer.products : undefined,
      offers: "offers" in answer ? answer.offers : undefined,
    });
  }),
);
