import { facebookLink, telegramLink, whatsappLink } from "./contactLinks.js";
import { isEmail, isRecord, maxDatabaseInteger, type Parsed } from "../../lib/validation.js";

export type AppSettingsInput = {
  businessName: string;
  contactEmail: string;
  phone: string;
  address: string;
  telegram: string;
  whatsapp: string;
  facebook: string;
  defaultLowStockThreshold: number;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
};

const chatLinks = [
  ["telegram", telegramLink, "Enter your Telegram username (like @myshop) or number with country code (like +855…)."],
  ["whatsapp", whatsappLink, "Enter your WhatsApp number with country code, like +855 12 345 678."],
  ["facebook", facebookLink, "Enter your Facebook page link, like https://facebook.com/myshop."],
] as const;

export function parseAppSettings(value: unknown): Parsed<AppSettingsInput> {
  if (!isRecord(value)) return "A settings object is required.";
  const { businessName, contactEmail, phone, address, defaultLowStockThreshold } = value;
  if (typeof businessName !== "string" || !businessName.trim()) return "Business name is required.";
  if (businessName.trim().length > 120) return "Business name must be 120 characters or fewer.";
  if (typeof contactEmail !== "string") return "Contact email must be text.";
  const normalizedEmail = contactEmail.trim().toLowerCase();
  if (normalizedEmail && !isEmail(normalizedEmail)) return "Enter a valid contact email address.";
  if (typeof phone !== "string" || phone.trim().length > 40) return "Phone number must be 40 characters or fewer.";
  if (typeof address !== "string" || address.trim().length > 500) return "Address must be 500 characters or fewer.";
  const links = { telegram: "", whatsapp: "", facebook: "" };
  for (const [field, toLink, problem] of chatLinks) {
    const typed = value[field] ?? "";
    const link = typeof typed === "string" && typed.length <= 200 ? toLink(typed.trim()) : null;
    if (link === null) return problem;
    links[field] = link;
  }
  const threshold = Number(defaultLowStockThreshold);
  if (!Number.isSafeInteger(defaultLowStockThreshold) || threshold < 0 || threshold > maxDatabaseInteger) {
    return "Default low-stock threshold must be a non-negative whole number.";
  }
  // Left out means unchanged, so a page opened before this setting existed cannot reopen a closed shop.
  const { maintenanceMode, maintenanceMessage } = value;
  if (maintenanceMode !== undefined && typeof maintenanceMode !== "boolean") {
    return "Maintenance mode must be on or off.";
  }
  if (maintenanceMessage !== undefined && (typeof maintenanceMessage !== "string" || maintenanceMessage.length > 300)) {
    return "The maintenance message must be 300 characters or fewer.";
  }
  return {
    ...(maintenanceMode === undefined ? {} : { maintenanceMode }),
    ...(maintenanceMessage === undefined ? {} : { maintenanceMessage: maintenanceMessage.trim() }),
    businessName: businessName.trim(),
    contactEmail: normalizedEmail,
    phone: phone.trim(),
    address: address.trim(),
    ...links,
    defaultLowStockThreshold: threshold,
  };
}
