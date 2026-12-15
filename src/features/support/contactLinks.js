// Turns what a customer typed into buttons staff can tap to answer: Telegram, a phone call or email.
// Only these three kinds of link are ever made.

const handle = /^[a-z][a-z0-9_]{4,31}$/i;

/** The ways to answer a ticket, best first. Each is { key, label, href, text }. */
export function contactOptions({ telegram = "", phone = "", email = "" }) {
  const options = [];
  const name = telegram.trim().replace(/^@/, "");
  if (name) {
    options.push({
      key: "telegram",
      label: "Telegram",
      text: handle.test(name) ? `@${name}` : telegram.trim(),
      href: handle.test(name) ? `https://t.me/${name}` : "",
    });
  }
  const digits = phone.replace(/\D/g, "");
  if (phone.trim()) {
    const plus = phone.trim().startsWith("+") ? "+" : "";
    options.push({ key: "phone", label: "Call", text: phone.trim(), href: digits ? `tel:${plus}${digits}` : "" });
  }
  if (email.trim()) {
    options.push({ key: "email", label: "Email", text: email.trim(), href: `mailto:${email.trim()}` });
  }
  return options;
}

/** One short line for a table cell, like "@dara_k". */
export const mainContact = (ticket) => contactOptions(ticket)[0]?.text ?? "No contact given";
