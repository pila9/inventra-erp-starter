import type { Prisma } from "@prisma/client";
import { HttpError } from "./httpError.js";

/**
 * Atomically removes stock inside a transaction. Throws (rolling the transaction back)
 * when there is not enough, so partial stock movements are never saved.
 */
export async function consumeStock(
  transaction: Prisma.TransactionClient,
  productId: number,
  quantity: number,
  missingMessage: string,
) {
  const updated = await transaction.product.updateMany({
    where: { id: productId, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } },
  });
  if (updated.count === 1) return;

  const product = await transaction.product.findUnique({
    where: { id: productId },
    select: { name: true, stock: true },
  });
  throw product
    ? new HttpError(409, `Insufficient ${product.name}: ${quantity} required, ${product.stock} available.`)
    : new HttpError(404, missingMessage);
}
