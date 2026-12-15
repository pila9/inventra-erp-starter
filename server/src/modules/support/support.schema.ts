import { isEmail, isOneOf, isRecord, type Parsed } from "../../lib/validation.js";

export const supportCategories = ["GENERAL", "ACCOUNT", "INVENTORY", "PRODUCTION", "ORDERS", "TECHNICAL"] as const;
export const supportPriorities = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
export const supportStatuses = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const;

export type SupportTicketInput = {
  requester: string;
  /** All three are optional, but at least one is needed so staff can answer. */
  email: string;
  phone: string;
  telegram: string;
  subject: string;
  category: (typeof supportCategories)[number];
  priority: (typeof supportPriorities)[number];
  description: string;
};

const phonePattern = /^\+?[\d\s()-]{6,30}$/;
const firstLine = (text: string) => text.split(/\r?\n/)[0].trim();

/**
 * Checks a support ticket. Staff and the shop both use it. The subject may be left out: the start of the
 * message is used, so a customer on a phone is not asked to write a title.
 */
export function parseSupportTicket(value: unknown): Parsed<SupportTicketInput> {
  if (!isRecord(value)) return "A support ticket object is required.";
  const { requester, subject, category, priority, description } = value;
  const text = (field: unknown) => (typeof field === "string" ? field.trim() : "");
  const email = text(value.email);
  const phone = text(value.phone);
  const telegram = text(value.telegram).replace(/^https?:\/\/(www\.)?(t|telegram)\.me\//i, "");
  if (typeof requester !== "string" || !requester.trim()) return "Your name is required.";
  if (requester.trim().length > 120) return "Your name must be 120 characters or fewer.";
  if (email && !isEmail(email)) return "That email address does not look right. Check it, or leave it empty.";
  if (phone && !phonePattern.test(phone)) return "That phone number does not look right. Use digits, like 012 345 678.";
  if (telegram.length > 60) return "Telegram must be 60 characters or fewer.";
  if (!email && !phone && !telegram) return "Add a phone number, Telegram or email so we can answer you.";
  if (!isOneOf(supportCategories, category)) return "Choose a valid support category.";
  const normalizedPriority = priority ?? "NORMAL";
  if (!isOneOf(supportPriorities, normalizedPriority)) return "Choose a valid support priority.";
  if (typeof description !== "string" || !description.trim()) return "Tell us how we can help.";
  if (description.trim().length > 4000) return "Description must be 4,000 characters or fewer.";
  const title = text(subject) || firstLine(description).slice(0, 80);
  if (title.length > 160) return "Subject must be 160 characters or fewer.";
  return {
    requester: requester.trim(),
    email: email.toLowerCase(),
    phone,
    telegram,
    subject: title,
    category,
    priority: normalizedPriority,
    description: description.trim(),
  };
}

export function parseSupportReply(value: unknown): Parsed<{ message: string }> {
  if (!isRecord(value) || typeof value.message !== "string" || !value.message.trim()) {
    return "A reply message is required.";
  }
  if (value.message.trim().length > 2000) return "Reply must be 2,000 characters or fewer.";
  return { message: value.message.trim() };
}
