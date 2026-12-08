/**
 * Turns what the owner types (a username, a number or a link) into a safe chat link.
 * Each returns "" for an empty value and null for a value it cannot use.
 * Only these three sites are ever linked to.
 */

const phoneDigits = (value: string) => (/^\+?[\d\s()-]+$/.test(value) ? value.replace(/\D/g, "") : "");

const withoutSite = (value: string, site: RegExp) => value.replace(site, "").replace(/\/+$/, "");

/** WhatsApp needs the country code, so a local number starting with 0 is refused. */
const internationalNumber = (digits: string) => /^[1-9]\d{7,14}$/.test(digits);

export function telegramLink(value: string) {
  if (!value) return "";
  const handle = withoutSite(value, /^(https?:\/\/)?(www\.)?(t|telegram)\.me\//i).replace(/^@/, "");
  if (/^[a-z][a-z0-9_]{4,31}$/i.test(handle)) return `https://t.me/${handle}`;
  const digits = phoneDigits(handle);
  return handle.startsWith("+") && internationalNumber(digits) ? `https://t.me/+${digits}` : null;
}

export function whatsappLink(value: string) {
  if (!value) return "";
  const digits = phoneDigits(withoutSite(value, /^(https?:\/\/)?(www\.)?wa\.me\//i));
  return internationalNumber(digits) ? `https://wa.me/${digits}` : null;
}

export function facebookLink(value: string) {
  if (!value) return "";
  const page = withoutSite(value, /^(https?:\/\/)?((www|m|web)\.)?(facebook|fb)\.com\//i);
  // A page name, or the "profile.php?id=" address of a page that has no name yet.
  const usable = /^([a-z0-9.-]{3,80}|profile\.php\?id=\d+|p\/[a-z0-9._%-]+|share\/[a-z0-9]+)$/i.test(page);
  return usable ? `https://www.facebook.com/${page}` : null;
}
