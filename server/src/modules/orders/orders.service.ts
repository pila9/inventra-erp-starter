import type { Prisma } from "@prisma/client";
import { HttpError } from "../../lib/httpError.js";
import { roundMoney } from "../../lib/money.js";
import { prisma } from "../../lib/prisma.js";
import { consumeStock } from "../../lib/stock.js";
import { claimPromo } from "../promos/promos.service.js";
import type { RefundInput, SalesOrderInput } from "./orders.schema.js";

export const salesOrderDetails = {
  items: { orderBy: { id: "asc" as const } },
  // Only whether PayWay was used; the QR picture is large.
  payway: { select: { tranId: true } },
};

const fulfillableStatuses = ["OPEN", "PROCESSING"];

export function listOrders() {
  return prisma.salesOrder.findMany({ include: salesOrderDetails, orderBy: { createdAt: "desc" } });
}

type Db = Prisma.TransactionClient;

/**
 * Looks up the products and prices the items from the database, never from what the browser sent.
 * Name (with color and size), SKU and price are copied onto the line so later product edits do not rewrite history.
 * `checkStock` is off when a customer only asks what a promo code would take off.
 */
export async function priceItems(db: Db, items: SalesOrderInput["items"], checkStock = true) {
  const products = await db.product.findMany({
    where: { id: { in: items.map((item) => item.productId) } },
    select: { id: true, name: true, color: true, size: true, sku: true, category: true, stock: true, unitPrice: true },
  });
  if (products.length !== items.length) {
    throw new HttpError(404, "One or more order products were not found.");
  }
  const notSellable = products.find((product) => product.category !== "Finished Good");
  if (notSellable) throw new HttpError(400, `${notSellable.name} is not a finished good available for sale.`);

  const productById = new Map(products.map((product) => [product.id, product]));
  const orderItems = items.map((item) => {
    const product = productById.get(item.productId)!;
    if (checkStock && item.quantity > product.stock) {
      throw new HttpError(
        409,
        `Insufficient ${product.name}: ${item.quantity} requested, ${product.stock} currently available.`,
      );
    }
    // Staff need the color and size to pack the right item.
    const details = [product.color, product.size].filter(Boolean).join(", ");
    const productName = details ? `${product.name} (${details})` : product.name;
    return { ...item, productName, sku: product.sku, unitPrice: product.unitPrice };
  });

  const subtotal = roundMoney(orderItems.reduce((total, item) => total + item.quantity * item.unitPrice, 0));
  if (!Number.isFinite(subtotal)) throw new HttpError(400, "Order total exceeds supported limits.");
  return { orderItems, subtotal };
}

/** How long an order may wait for the database, and run. More than Prisma's 2 and 5 seconds. */
const orderTransaction = { maxWait: 10_000, timeout: 20_000 };

/**
 * Creates the order. When a promo code is given, the server checks it again and works out the discount itself,
 * and the use is counted in the same transaction, so a failed order never uses up a code.
 */
export function createOrder(input: SalesOrderInput) {
  return prisma.$transaction(async (transaction) => {
    const { orderItems, subtotal } = await priceItems(transaction, input.items);
    let discountCode = "";
    let discountAmount = 0;
    if (input.promoCode) {
      const { promo, discount } = await claimPromo(transaction, input.promoCode, subtotal, input.shopCustomerId);
      discountCode = promo.code;
      discountAmount = discount;
    }
    // What the customer pays. The discount never takes it below zero.
    const totalAmount = roundMoney(Math.max(0, subtotal - discountAmount));

    const { customer, email, notes, shopCustomerId } = input;
    return transaction.salesOrder.create({
      data: {
        customer,
        email,
        notes,
        shopCustomerId,
        totalAmount,
        discountCode,
        discountAmount,
        items: { create: orderItems },
      },
      include: salesOrderDetails,
    });
    // Prisma gives up after 2 seconds of waiting and 5 of running. On a busy moment that would turn away a
    // customer's order, so allow more time. Orders that arrive together wait their turn.
  }, orderTransaction);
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

export async function findOrder(id: number) {
  const order = await prisma.salesOrder.findUnique({ where: { id }, include: salesOrderDetails });
  if (!order) throw new HttpError(404, "Order not found.");
  return order;
}

/** Records or clears that the money has arrived. A cancelled order cannot be newly marked as paid. */
export async function setOrderPaid(id: number, paid: boolean) {
  const changed = await prisma.salesOrder.updateMany({
    where: { id, ...(paid ? { status: { not: "CANCELLED" }, paidAt: null } : { refundedAt: null }) },
    data: paid ? { paidAt: new Date(), paymentIssue: "" } : { paidAt: null },
  });
  const order = await findOrder(id);
  if (changed.count !== 1) {
    if (!paid) throw new HttpError(409, "Remove the refund record first.");
    if (!order.paidAt) throw new HttpError(409, "A cancelled order cannot be marked as paid.");
  }
  return order;
}

/** Tells the customer what is wrong with their payment. An empty message clears it. */
export async function setPaymentIssue(id: number, message: string) {
  const changed = await prisma.salesOrder.updateMany({
    where: { id, paidAt: null, refundedAt: null },
    data: { paymentIssue: message },
  });
  const order = await findOrder(id);
  if (changed.count !== 1) throw new HttpError(409, "This order is already paid or refunded.");
  return order;
}

/**
 * Records money sent back, optionally cancelling the order or returning its goods to stock.
 * A cancelled order qualifies even unpaid: the money may have arrived late.
 */
export function recordRefund(id: number, { amount, note, cancelOrder, restock }: RefundInput) {
  return prisma.$transaction(async (transaction) => {
    const order = await transaction.salesOrder.findUnique({ where: { id }, include: salesOrderDetails });
    if (!order) throw new HttpError(404, "Order not found.");
    if (!order.paidAt && order.status !== "CANCELLED") {
      throw new HttpError(409, "Only a paid or cancelled order can be refunded.");
    }
    if (amount > order.totalAmount) throw new HttpError(400, "The refund cannot be more than the order total.");

    if (cancelOrder) {
      const cancelled = await transaction.salesOrder.updateMany({
        where: { id, status: { in: fulfillableStatuses } },
        data: { status: "CANCELLED" },
      });
      if (cancelled.count !== 1) throw new HttpError(409, "Only open or processing orders can be cancelled.");
    }
    if (restock) {
      // Stock left only if the order was fulfilled, and may come back only once.
      const claimed = await transaction.salesOrder.updateMany({
        where: { id, status: "FULFILLED", restockedAt: null },
        data: { restockedAt: new Date() },
      });
      if (claimed.count !== 1) throw new HttpError(409, "These items cannot be added back to stock.");
      for (const item of order.items) {
        await transaction.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    return transaction.salesOrder.update({
      where: { id },
      data: {
        refundedAt: order.refundedAt ?? new Date(),
        refundAmount: amount,
        refundNote: note,
        refundReply: "",
        paymentIssue: "",
      },
      include: salesOrderDetails,
    });
  });
}

/** Answers a customer's refund request with no. */
export async function declineRefund(id: number, message: string) {
  const changed = await prisma.salesOrder.updateMany({
    where: { id, refundRequest: { not: "" }, refundedAt: null },
    data: { refundReply: message },
  });
  const order = await findOrder(id);
  if (changed.count !== 1) throw new HttpError(409, "There is no refund request to answer.");
  return order;
}

export async function removeRefund(id: number) {
  await findOrder(id);
  return prisma.salesOrder.update({
    where: { id },
    data: { refundedAt: null, refundAmount: 0, refundNote: "" },
    include: salesOrderDetails,
  });
}

export function fulfillOrder(id: number) {
  return prisma.$transaction(async (transaction) => {
    const existing = await transaction.salesOrder.findUnique({ where: { id }, include: salesOrderDetails });
    if (!existing) throw new HttpError(404, "Order not found.");
    if (!fulfillableStatuses.includes(existing.status)) {
      throw new HttpError(409, "Only open or processing orders can be fulfilled.");
    }
    if (existing.refundedAt && existing.refundAmount >= existing.totalAmount) {
      throw new HttpError(409, "This order was refunded in full. Cancel it instead.");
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
