import { isEmail, isValidPassword, type Parsed } from "../../lib/validation.js";

export type FirstAdminInput = { fullName: string; email: string; password: string };

export function parseFirstAdmin(value: Record<string, unknown>): Parsed<FirstAdminInput> {
  const { fullName, email, password } = value;
  if (typeof fullName !== "string" || !fullName.trim() || fullName.trim().length > 120) {
    return "Enter your name (up to 120 characters).";
  }
  if (typeof email !== "string" || !isEmail(email.trim())) return "Enter a valid email address.";
  if (!isValidPassword(password)) return "Password must be between 12 and 128 characters.";
  return { fullName: fullName.trim(), email: email.trim().toLowerCase(), password };
}
