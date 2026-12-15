import type { Prisma } from "@prisma/client";
import { HttpError } from "../../lib/httpError.js";
import { roundMoney } from "../../lib/money.js";
import { prisma } from "../../lib/prisma.js";
import { normalizePromoCode, type PromoInput } from "./promos.schema.js";

type Db = Prisma.TransactionClient;
type Promo = Prisma.PromoCodeGetPayload<object>;

const dollars = (amount: number) => `$${amount.toFixed(2)}`;
const shortDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** What the code takes off. Never more than the goods cost, so a total cannot go below zero. */
export function discountFor(promo: Pick<Promo, "type" | "value">, subtotal: number) {
  const wanted = promo.type === "PERCENT" ? roundMoney((subtotal * promo.value) / 100) : roundMoney(promo.value);
  return Math.max(0, Math.min(wanted, roundMoney(subtotal)));
}

const notValid = () => new HttpError(400, "That promo code is not valid. Check it and try again.");
const usedUp = () => new HttpError(400, "Sorry, this promo code has been used up.");
const alreadyUsed = () => new HttpError(400, "You have already used this promo code.");

async function usedByCustomer(db: Db, promo: Promo, shopCustomerId: number) {
  // A cancelled order gives the use back to the customer.
  return db.salesOrder.count({
    where: { shopCustomerId, discountCode: promo.code, status: { not: "CANCELLED" } },
  });
}

/**
 * Finds the code and checks every rule against this bag. Throws a plain-English 400 when the code cannot be used.
 * `subtotal` is the price of the goods before any discount, worked out by the server.
 */
export async function checkPromo(
  db: Db,
  typedCode: string,
  subtotal: number,
  shopCustomerId?: number,
  now = new Date(),
) {
  const code = normalizePromoCode(typedCode);
  const promo = code ? await db.promoCode.findUnique({ where: { code } }) : null;
  // A switched-off code looks the same as one that never existed.
  if (!promo || !promo.active) throw notValid();
  if (promo.startsAt && promo.startsAt > now) {
    throw new HttpError(400, `This promo code starts on ${shortDate(promo.startsAt)}.`);
  }
  if (promo.endsAt && promo.endsAt <= now) throw new HttpError(400, "This promo code has expired.");
  if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) throw usedUp();
  if (subtotal < promo.minOrderAmount) {
    throw new HttpError(
      400,
      `Add ${dollars(roundMoney(promo.minOrderAmount - subtotal))} more to your bag to use this code. The minimum order is ${dollars(promo.minOrderAmount)}.`,
    );
  }
  if (promo.oncePerCustomer) {
    if (!shopCustomerId) throw new HttpError(400, "Sign in to use this promo code.");
    if ((await usedByCustomer(db, promo, shopCustomerId)) > 0) throw alreadyUsed();
  }
  return { promo, discount: discountFor(promo, subtotal) };
}

/**
 * Checks the code and counts one use, inside the order's transaction. If the order fails afterwards the
 * transaction rolls back and the use is not counted. Two orders racing for the last use cannot both win.
 */
export async function claimPromo(db: Db, typedCode: string, subtotal: number, shopCustomerId?: number) {
  const checked = await checkPromo(db, typedCode, subtotal, shopCustomerId);
  const { promo } = checked;
  // The use is claimed in one statement, so the limit holds even when orders arrive at the same moment.
  const claimed = await db.promoCode.updateMany({
    where: { id: promo.id, active: true, ...(promo.maxUses !== null && { usedCount: { lt: promo.maxUses } }) },
    data: { usedCount: { increment: 1 } },
  });
  if (claimed.count !== 1) throw promo.maxUses !== null ? usedUp() : notValid();
  // Looked at again now that this order holds the code's row, so the same customer cannot win twice at once.
  if (promo.oncePerCustomer && shopCustomerId && (await usedByCustomer(db, promo, shopCustomerId)) > 0) {
    throw alreadyUsed();
  }
  return checked;
}

export const listPromos = () => prisma.promoCode.findMany({ orderBy: { createdAt: "desc" } });

export async function createPromo(input: PromoInput) {
  try {
    return await prisma.promoCode.create({ data: input });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") throw new HttpError(409, "That promo code already exists.");
    throw error;
  }
}

/** The code itself is never changed, because orders refer to it. */
export async function updatePromo(id: number, { code: _code, ...input }: PromoInput) {
  const changed = await prisma.promoCode.updateMany({ where: { id }, data: input });
  if (changed.count !== 1) throw new HttpError(404, "Promo code not found.");
  return prisma.promoCode.findUniqueOrThrow({ where: { id } });
}

export async function deletePromo(id: number) {
  const removed = await prisma.promoCode.deleteMany({ where: { id } });
  if (removed.count !== 1) throw new HttpError(404, "Promo code not found.");
}
