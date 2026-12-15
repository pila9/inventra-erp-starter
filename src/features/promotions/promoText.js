import { formatMoney } from "../../utils/format.js";

export const promoTypeLabels = { PERCENT: "Percent off", FIXED: "Dollars off" };

/** "10% off" or "$5.00 off". */
export const describeDiscount = ({ type, value }) =>
  type === "PERCENT" ? `${value}% off` : `${formatMoney(value)} off`;

/** Where a code stands today, in one word for the table. */
export function promoState(promo, now = new Date()) {
  if (!promo.active) return "OFF";
  if (promo.endsAt && new Date(promo.endsAt) <= now) return "EXPIRED";
  if (promo.startsAt && new Date(promo.startsAt) > now) return "SCHEDULED";
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return "USED_UP";
  return "LIVE";
}

export const promoStateLabels = {
  LIVE: "Live",
  OFF: "Switched off",
  EXPIRED: "Expired",
  SCHEDULED: "Not started",
  USED_UP: "Used up",
};

/** A date typed in the form becomes the start or the very end of that day, in the browser's time zone. */
export const startOfDay = (day) => (day ? new Date(`${day}T00:00:00`).toISOString() : null);
export const endOfDay = (day) => (day ? new Date(`${day}T23:59:59`).toISOString() : null);
