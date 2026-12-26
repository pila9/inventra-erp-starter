export const formatMoney = (amount) =>
  `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const documentNumber = (prefix) => (id) => `${prefix}-${String(id).padStart(5, "0")}`;
export const salesOrderNumber = documentNumber("SO");
export const productionOrderNumber = documentNumber("MO");
export const supportTicketNumber = documentNumber("SUP");

export const formatDate = (value) => new Date(value).toLocaleDateString();
export const formatDateTime = (value) => new Date(value).toLocaleString();

/** "Mar 4" for a YYYY-MM-DD string. Noon avoids time-zone rollover. */
export const formatShortDay = (day) =>
  new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

export const initials = (fullName) =>
  fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

/** Case-insensitive search across several fields. */
export const matchesQuery = (query, ...fields) => fields.join(" ").toLowerCase().includes(query.toLowerCase());
