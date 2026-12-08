import { isEmail, isRecord, type Parsed } from "../../lib/validation.js";

export type CustomerInput = { name: string; email: string; phone: string };

export function parseCustomer(value: unknown): Parsed<CustomerInput> {
  if (!isRecord(value)) return "A customer object is required.";
  const { name, email = "", phone = "" } = value;
  if (typeof name !== "string" || !name.trim()) return "Customer name is required.";
  if (name.trim().length > 120) return "Customer name must be 120 characters or fewer.";
  if (typeof email !== "string") return "Customer email must be text.";
  if (email.trim() && !isEmail(email.trim())) return "Enter a valid customer email address.";
  if (typeof phone !== "string" || phone.trim().length > 40) return "Phone number must be 40 characters or fewer.";
  return { name: name.trim(), email: email.trim(), phone: phone.trim() };
}
