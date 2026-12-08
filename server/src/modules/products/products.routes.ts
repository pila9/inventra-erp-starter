import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { requireId, route, valid } from "../../lib/route.js";
import { isPositiveInteger, isRecord } from "../../lib/validation.js";
import { parseProduct } from "./products.schema.js";

export const productsRouter = Router();

productsRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await prisma.product.findMany({ orderBy: { createdAt: "desc" } }));
  }),
);

productsRouter.post(
  "/",
  route(async (request, response) => {
    const data = valid(parseProduct(request.body));
    response.status(201).json(await prisma.product.create({ data }));
  }),
);

productsRouter.patch(
  "/:id",
  route(async (request, response) => {
    const id = requireId(request, "Product");
    const data = valid(parseProduct(request.body));
    response.json(await prisma.product.update({ where: { id }, data }));
  }),
);

productsRouter.post(
  "/:id/sales",
  route(async (request, response) => {
    const id = requireId(request, "Product");
    const quantity = isRecord(request.body) ? request.body.quantity : undefined;
    if (!isPositiveInteger(quantity)) throw new HttpError(400, "Sale quantity must be a positive whole number.");

    // The stock condition makes check-and-decrement a single atomic statement.
    const result = await prisma.product.updateMany({
      where: { id, stock: { gte: quantity } },
      data: { stock: { decrement: quantity } },
    });
    if (result.count === 0) {
      const product = await prisma.product.findUnique({ where: { id } });
      throw product
        ? new HttpError(409, "Sale quantity exceeds available stock.")
        : new HttpError(404, "Product not found.");
    }
    response.json(await prisma.product.findUniqueOrThrow({ where: { id } }));
  }),
);

productsRouter.delete(
  "/:id",
  route(async (request, response) => {
    await prisma.product.delete({ where: { id: requireId(request, "Product") } });
    response.status(204).end();
  }),
);
