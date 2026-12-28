import type { ActivityEntry } from "./activity.service.js";

type Body = Record<string, unknown>;
type Names = { product?: string; customer?: string };
type Change = Pick<ActivityEntry, "action" | "area" | "summary">;

const text = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 80) : "");
const count = (value: unknown) => (typeof value === "number" ? value : "?");

/**
 * Turns a request into a plain sentence. Only a few safe fields are read (names, SKUs, quantities);
 * passwords, photos and payment details are never copied. Returns null for requests that need no log line.
 */
export function describeChange(method: string, path: string, body: Body, names: Names): Change | null {
  const id = /\/(\d+)(?:\/|$)/.exec(path)?.[1];
  const product = names.product ?? (id ? `#${id}` : "");
  const order = `order #${id ?? "?"}${names.customer ? ` (${names.customer})` : ""}`;
  const is = (verb: string, pattern: RegExp) => method === verb && pattern.test(path);

  // Inventory
  if (is("POST", /^\/products\/photo-from-link$/)) return null;
  // Only suggests details; adding the product is logged.
  if (is("POST", /^\/products\/ai-draft$/)) return null;
  if (is("POST", /^\/products\/import$/)) {
    const rows = Array.isArray(body.rows) ? body.rows.length : 0;
    return { action: "ADD", area: "Inventory", summary: `Imported ${rows} products from Excel` };
  }
  if (is("POST", /^\/products\/slides$/))
    return { action: "ADD", area: "Shop slides", summary: `Added shop slide ${text(body.title)}` };
  if (is("PATCH", /^\/products\/slides\/\d+$/))
    return { action: "EDIT", area: "Shop slides", summary: `Edited shop slide #${id}` };
  if (is("DELETE", /^\/products\/slides\/\d+$/))
    return { action: "DELETE", area: "Shop slides", summary: `Deleted shop slide #${id}` };
  if (is("POST", /^\/products$/)) {
    return { action: "ADD", area: "Inventory", summary: `Added product ${text(body.name)} (${text(body.sku)})` };
  }
  if (is("PATCH", /^\/products\/\d+$/)) {
    return { action: "EDIT", area: "Inventory", summary: `Edited product ${text(body.name) || product}` };
  }
  if (is("POST", /^\/products\/\d+\/sales$/)) {
    return { action: "ACTION", area: "Inventory", summary: `Recorded sale of ${count(body.quantity)} × ${product}` };
  }
  if (is("POST", /^\/products\/\d+\/receipts$/)) {
    return { action: "ACTION", area: "Inventory", summary: `Received ${count(body.quantity)} × ${product}` };
  }
  if (is("PUT", /^\/products\/\d+\/image$/))
    return { action: "EDIT", area: "Inventory", summary: `Changed photo of ${product}` };
  if (is("DELETE", /^\/products\/\d+\/image$/))
    return { action: "EDIT", area: "Inventory", summary: `Removed photo of ${product}` };
  if (is("DELETE", /^\/products\/\d+$/))
    return { action: "DELETE", area: "Inventory", summary: `Deleted product ${product}` };

  // Orders
  if (is("POST", /^\/orders\/customers$/))
    return { action: "ADD", area: "Customers", summary: `Added customer ${text(body.name)}` };
  if (is("PATCH", /^\/orders\/customers\/\d+$/))
    return { action: "EDIT", area: "Customers", summary: `Edited customer #${id}` };
  if (is("DELETE", /^\/orders\/customers\/\d+$/))
    return { action: "DELETE", area: "Customers", summary: `Deleted customer #${id}` };
  if (is("POST", /^\/orders$/))
    return { action: "ADD", area: "Orders", summary: `Created an order for ${text(body.customer)}` };
  const orderActions: [RegExp, string, ActivityEntry["action"]][] = [
    [/\/process$/, "Started processing", "ACTION"],
    [/\/fulfill$/, "Fulfilled", "ACTION"],
    [/\/cancel$/, "Cancelled", "ACTION"],
    [/\/pay$/, "Marked as paid:", "ACTION"],
    [/\/unpay$/, "Marked as not paid:", "ACTION"],
    [/\/payment-issue$/, "Saved a payment problem on", "EDIT"],
    [/\/refund-decline$/, "Said no to the refund request on", "ACTION"],
    [/\/payway-check$/, "Checked PayWay for", "ACTION"],
  ];
  if (/^\/orders\/\d+\//.test(path)) {
    if (is("POST", /\/refund$/)) return { action: "ACTION", area: "Orders", summary: `Saved a refund on ${order}` };
    if (is("DELETE", /\/refund$/))
      return { action: "DELETE", area: "Orders", summary: `Removed the refund on ${order}` };
    const found = orderActions.find(([pattern]) => method === "POST" && pattern.test(path));
    if (found) return { action: found[2], area: "Orders", summary: `${found[1]} ${order}` };
  }

  // Promo codes
  if (is("POST", /^\/promos$/))
    return { action: "ADD", area: "Promotions", summary: `Added promo code ${text(body.code).toUpperCase()}` };
  if (is("PATCH", /^\/promos\/\d+$/))
    return {
      action: "EDIT",
      area: "Promotions",
      summary: `Edited promo code ${text(body.code).toUpperCase() || `#${id}`}`,
    };
  if (is("DELETE", /^\/promos\/\d+$/))
    return { action: "DELETE", area: "Promotions", summary: `Deleted promo code #${id}` };

  // Production
  if (is("POST", /^\/production\/orders$/))
    return { action: "ADD", area: "Production", summary: "Planned a production order" };
  if (is("POST", /^\/production\/orders\/\d+\/complete$/))
    return { action: "ACTION", area: "Production", summary: `Completed production order #${id}` };
  if (is("POST", /^\/production\/orders\/\d+\/cancel$/))
    return { action: "ACTION", area: "Production", summary: `Cancelled production order #${id}` };

  // Support
  if (is("POST", /^\/support\/tickets$/))
    return { action: "ADD", area: "Support", summary: `Opened a support ticket ${text(body.subject)}` };
  if (is("PATCH", /^\/support\/tickets\/\d+$/))
    return { action: "EDIT", area: "Support", summary: `Updated support ticket #${id}` };
  if (is("POST", /^\/support\/tickets\/\d+\/replies$/))
    return { action: "ACTION", area: "Support", summary: `Replied to support ticket #${id}` };

  if (is("POST", /^\/support\/bot\/answers$/))
    return { action: "ADD", area: "Support", summary: "Added a helper bot answer" };
  if (is("PATCH", /^\/support\/bot\/answers\/\d+$/))
    return { action: "EDIT", area: "Support", summary: `Changed helper bot answer #${id}` };
  if (is("DELETE", /^\/support\/bot\/answers\/\d+$/))
    return { action: "DELETE", area: "Support", summary: `Deleted helper bot answer #${id}` };
  if (is("POST", /^\/support\/bot\/starter$/))
    return { action: "ADD", area: "Support", summary: "Added the starter helper bot answers" };
  if (is("POST", /^\/support\/bot\/connect$/))
    return { action: "ACTION", area: "Support", summary: "Connected the helper bot to Telegram" };

  // Settings
  if (is("PATCH", /^\/settings$/)) return { action: "EDIT", area: "Settings", summary: "Changed business settings" };
  if (is("PUT", /^\/settings\/banks$/))
    return { action: "EDIT", area: "Settings", summary: "Changed bank transfer details" };
  if (is("PUT", /^\/settings\/khqr$/)) return { action: "EDIT", area: "Settings", summary: "Changed the KHQR code" };
  if (is("DELETE", /^\/settings\/khqr$/))
    return { action: "DELETE", area: "Settings", summary: "Removed the KHQR code" };

  // Team
  if (is("POST", /^\/users$/))
    return {
      action: "ADD",
      area: "User access",
      summary: `Added team member ${text(body.email) || text(body.fullName)}`,
    };
  if (is("PATCH", /^\/users\/\d+$/))
    return { action: "EDIT", area: "User access", summary: `Edited team member #${id}` };
  if (is("DELETE", /^\/users\/\d+$/))
    return { action: "DELETE", area: "User access", summary: `Deleted team member #${id}` };

  const verbs: Record<string, ActivityEntry["action"]> = { POST: "ADD", PATCH: "EDIT", PUT: "EDIT", DELETE: "DELETE" };
  return { action: verbs[method] ?? "ACTION", area: "Other", summary: `${method} ${path}` };
}
