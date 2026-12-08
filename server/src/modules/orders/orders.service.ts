import { HttpError } from "../../lib/httpError.js";
import { roundMoney } from "../../lib/money.js";
import { prisma } from "../../lib/prisma.js";
import { consumeStock } from "../../lib/stock.js";
import type { SalesOrderInput } from "./orders.schema.js";

export const salesOrderDetails = { items: { orderBy: { id: "asc" as const } } };

const fulfillableStatuses = ["OPEN", "PROCESSING"];

export function listOrders() {
  return prisma.salesOrder.findMany({ include: salesOrderDetails, orderBy: { createdAt: "desc" } });
}

export async function createOrder(input: SalesOrderInput) {
  const products = await prisma.product.findMany({
    where: { id: { in: input.items.map((item) => item.productId) } },
    select: { id: true, name: true, sku: true, category: true, stock: true, unitPrice: true },
  });
  if (products.length !== input.items.length) {
    throw new HttpError(404, "One or more order products were not found.");
  }
  const notSellable = products.find((product) => product.category !== "Finished Good");
  if (notSellable) throw new HttpError(400, `${notSellable.name} is not a finished good available for sale.`);

  const productById = new Map(products.map((product) => [product.id, product]));
  // Name, SKU and price are copied onto the line so later product edits do not rewrite history.
  const orderItems = input.items.map((item) => {
    const product = productById.get(item.productId)!;
    if (item.quantity > product.stock) {
      throw new HttpError(
        409,
        `Insufficient ${product.name}: ${item.quantity} requested, ${product.stock} currently available.`,
      );
    }
    return { ...item, productName: product.name, sku: product.sku, unitPrice: product.unitPrice };
  });

  const totalAmount = roundMoney(orderItems.reduce((total, item) => total + item.quantity * item.unitPrice, 0));
  if (!Number.isFinite(totalAmount)) throw new HttpError(400, "Order total exceeds supported limits.");

  const { customer, email, notes } = input;
  return prisma.salesOrder.create({
    data: { customer, email, notes, totalAmount, items: { create: orderItems } },
    include: salesOrderDetails,
  });
}

/** Moves an order to `status` only if it is currently in one of `from`. */
export async function transitionOrder(id: number, from: string[], status: string, conflictMessage: string) {
  const changed = await prisma.salesOrder.updateMany({ where: { id, status: { in: from } }, data: { status } });
  if (changed.count !== 1) {
    const order = await prisma.salesOrder.findUnique({ where: { id }, select: { id: true } });
    throw order ? new HttpError(409, conflictMessage) : new HttpError(404, "Order not found.");
  }
  return prisma.salesOrder.findUniqueOrThrow({ where: { id }, include: salesOrderDetails });
}

export function fulfillOrder(id: number) {
  return prisma.$transaction(async (transaction) => {
    const existing = await transaction.salesOrder.findUnique({ where: { id }, include: salesOrderDetails });
    if (!existing) throw new HttpError(404, "Order not found.");
    if (!fulfillableStatuses.includes(existing.status)) {
      throw new HttpError(409, "Only open or processing orders can be fulfilled.");
    }
    const claimed = await transaction.salesOrder.updateMany({
      where: { id, status: { in: fulfillableStatuses } },
      data: { status: "FULFILLED", fulfilledAt: new Date() },
    });
    if (claimed.count !== 1) throw new HttpError(409, "This order has already been processed.");

    for (const item of existing.items) {
      await consumeStock(transaction, item.productId, item.quantity, `${item.productName} is no longer available.`);
    }
    return transaction.salesOrder.findUniqueOrThrow({ where: { id }, include: salesOrderDetails });
  });
}
