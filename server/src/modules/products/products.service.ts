import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { maxDatabaseInteger } from "../../lib/validation.js";

/** What every product response includes: whether there is a photo, never the photo itself. */
export const productDetails = { image: { select: { updatedAt: true } } };

/** Adds delivered goods to stock and takes them off the "incoming" count. */
export function receiveStock(id: number, quantity: number) {
  return prisma.$transaction(async (transaction) => {
    const updated = await transaction.product.updateMany({
      where: { id, stock: { lte: maxDatabaseInteger - quantity } },
      data: { stock: { increment: quantity } },
    });
    const product = await transaction.product.findUnique({ where: { id } });
    if (!product) throw new HttpError(404, "Product not found.");
    if (updated.count !== 1) throw new HttpError(409, "Stock would exceed the supported limit.");
    return transaction.product.update({
      include: productDetails,
      where: { id },
      data: { incoming: Math.max(0, product.incoming - quantity) },
    });
  });
}
