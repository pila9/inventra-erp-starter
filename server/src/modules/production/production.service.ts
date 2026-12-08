import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { consumeStock } from "../../lib/stock.js";
import { maxDatabaseInteger } from "../../lib/validation.js";
import type { ProductionOrderInput } from "./production.schema.js";

const orderDetails = { outputProduct: true, materials: { include: { product: true } } } as const;

export function listProductionOrders() {
  return prisma.productionOrder.findMany({ include: orderDetails, orderBy: { createdAt: "desc" } });
}

export async function createProductionOrder(input: ProductionOrderInput) {
  const productIds = [input.outputProductId, ...input.materials.map((item) => item.productId)];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, category: true },
  });
  const output = products.find((product) => product.id === input.outputProductId);
  if (!output) throw new HttpError(404, "Finished product not found.");
  if (output.category !== "Finished Good") throw new HttpError(400, "Production output must be a Finished Good.");

  const rawMaterials = products.filter((product) => product.id !== input.outputProductId);
  if (rawMaterials.length !== input.materials.length) {
    throw new HttpError(404, "One or more raw materials were not found.");
  }
  const invalidMaterial = rawMaterials.find((product) => product.category !== "Raw Material");
  if (invalidMaterial) throw new HttpError(400, `${invalidMaterial.name} is not a Raw Material.`);

  const { outputProductId, quantity, materials } = input;
  return prisma.productionOrder.create({
    data: { outputProductId, quantity, materials: { create: materials } },
    include: orderDetails,
  });
}

/** Consumes the materials and receives the finished goods in one transaction. */
export function completeProductionOrder(id: number) {
  return prisma.$transaction(async (transaction) => {
    const existing = await transaction.productionOrder.findUnique({ where: { id }, include: orderDetails });
    if (!existing) throw new HttpError(404, "Production order not found.");
    if (existing.status !== "PLANNED") throw new HttpError(409, "This production order is no longer planned.");
    if (existing.outputProduct.stock + existing.quantity > maxDatabaseInteger) {
      throw new HttpError(409, "Finished product stock would exceed the supported limit.");
    }

    const claimed = await transaction.productionOrder.updateMany({
      where: { id, status: "PLANNED" },
      data: { status: "COMPLETED", completedAt: new Date() },
    });
    if (claimed.count !== 1) throw new HttpError(409, "This production order has already been processed.");

    for (const material of existing.materials) {
      const required = material.quantityPerUnit * existing.quantity;
      if (!Number.isSafeInteger(required) || required > maxDatabaseInteger) {
        throw new HttpError(409, "Required material quantity exceeds available stock limits.");
      }
      await consumeStock(transaction, material.productId, required, "A required raw material no longer exists.");
    }

    await transaction.product.update({
      where: { id: existing.outputProductId },
      data: { stock: { increment: existing.quantity } },
    });
    return transaction.productionOrder.findUniqueOrThrow({ where: { id }, include: orderDetails });
  });
}

export async function cancelProductionOrder(id: number) {
  const changed = await prisma.productionOrder.updateMany({
    where: { id, status: "PLANNED" },
    data: { status: "CANCELLED" },
  });
  if (changed.count !== 1) {
    const order = await prisma.productionOrder.findUnique({ where: { id }, select: { id: true } });
    throw order
      ? new HttpError(409, "Only planned orders can be cancelled.")
      : new HttpError(404, "Production order not found.");
  }
  return prisma.productionOrder.findUniqueOrThrow({ where: { id }, include: orderDetails });
}
