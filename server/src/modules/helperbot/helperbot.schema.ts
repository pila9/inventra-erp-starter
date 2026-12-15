import { isRecord, type Parsed } from "../../lib/validation.js";

export type BotAnswerInput = { keywords: string; answer: string; active: boolean; alertOwner: boolean };

/** "Delivery,  ship ,HOW long" becomes "delivery, ship, how long". Each word needs at least 2 letters. */
export function cleanKeywords(value: string) {
  const words = value
    .split(/[,\n]/)
    .map((word) => word.trim().toLowerCase().replace(/\s+/g, " "))
    .filter((word) => word.length >= 2);
  return [...new Set(words)];
}

export function parseBotAnswer(value: unknown): Parsed<BotAnswerInput> {
  if (!isRecord(value)) return "An answer object is required.";
  const { keywords, answer, active, alertOwner } = value;
  if (typeof keywords !== "string") return "Add the words customers use, like: delivery, ship.";
  const words = cleanKeywords(keywords);
  if (!words.length) return "Add at least one word customers may write, like: delivery, ship.";
  if (words.length > 40) return "Use 40 words or fewer.";
  if (words.some((word) => word.length > 40)) return "Each word must be 40 letters or fewer.";
  if (typeof answer !== "string" || !answer.trim()) return "Write the answer the bot should send.";
  if (answer.trim().length > 1500) return "The answer must be 1,500 characters or fewer.";
  if (active !== undefined && typeof active !== "boolean") return "Active must be true or false.";
  if (alertOwner !== undefined && typeof alertOwner !== "boolean") return "Tell me too must be true or false.";
  return { keywords: words.join(", "), answer: answer.trim(), active: active ?? true, alertOwner: alertOwner ?? false };
}
