import { isEmail, isOneOf, isRecord, type Parsed } from "../../lib/validation.js";

export const supportCategories = ["GENERAL", "ACCOUNT", "INVENTORY", "PRODUCTION", "ORDERS", "TECHNICAL"] as const;
export const supportPriorities = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
export const supportStatuses = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const;

export type SupportTicketInput = {
  requester: string;
  email: string;
  subject: string;
  category: (typeof supportCategories)[number];
  priority: (typeof supportPriorities)[number];
  description: string;
};

export function parseSupportTicket(value: unknown): Parsed<SupportTicketInput> {
  if (!isRecord(value)) return "A support ticket object is required.";
  const { requester, email, subject, category, priority, description } = value;
  if (typeof requester !== "string" || !requester.trim()) return "Your name is required.";
  if (requester.trim().length > 120) return "Your name must be 120 characters or fewer.";
  if (typeof email !== "string" || !isEmail(email.trim())) return "Enter a valid email address.";
  if (typeof subject !== "string" || !subject.trim()) return "A subject is required.";
  if (subject.trim().length > 160) return "Subject must be 160 characters or fewer.";
  if (!isOneOf(supportCategories, category)) return "Choose a valid support category.";
  const normalizedPriority = priority ?? "NORMAL";
  if (!isOneOf(supportPriorities, normalizedPriority)) return "Choose a valid support priority.";
  if (typeof description !== "string" || !description.trim()) return "Describe the issue.";
  if (description.trim().length > 4000) return "Description must be 4,000 characters or fewer.";
  return {
    requester: requester.trim(),
    email: email.trim().toLowerCase(),
    subject: subject.trim(),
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
