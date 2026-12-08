import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { requireId, route, valid } from "../../lib/route.js";
import { isPositiveInteger, isQuantity, isRecord } from "../../lib/validation.js";
import { parseProduct, parseProductImage } from "./products.schema.js";
import { productDetails, receiveStock } from "./products.service.js";

export const productsRouter = Router();

productsRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await prisma.product.findMany({ include: productDetails, orderBy: { createdAt: "desc" } }));
  }),
);

productsRouter.post(
  "/",
  route(async (request, response) => {
    const data = valid(parseProduct(request.body));
    response.status(201).json(await prisma.product.create({ data, include: productDetails }));
  }),
);

productsRouter.patch(
  "/:id",
  route(async (request, response) => {
    const id = requireId(request, "Product");
    const { stock, incoming, ...details } = valid(parseProduct(request.body));
    // Quantities are only overwritten when sent, so editing a name cannot undo a recent stock movement.
    const body = request.body as Record<string, unknown>;
    const data = {
      ...details,
      ...(body.stock === undefined ? {} : { stock }),
      ...(body.incoming === undefined ? {} : { incoming }),
    };
    response.json(await prisma.product.update({ where: { id }, data, include: productDetails }));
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
    response.json(await prisma.product.findUniqueOrThrow({ where: { id }, include: productDetails }));
  }),
);

productsRouter.post(
  "/:id/receipts",
  route(async (request, response) => {
    const id = requireId(request, "Product");
    const quantity = isRecord(request.body) ? request.body.quantity : undefined;
    if (!isQuantity(quantity)) throw new HttpError(400, "Received quantity must be a positive whole number.");
    response.json(await receiveStock(id, quantity));
  }),
);

productsRouter.put(
  "/:id/image",
  route(async (request, response) => {
    const productId = requireId(request, "Product");
    const { data } = valid(parseProductImage(request.body));
    await prisma.product.findUniqueOrThrow({ where: { id: productId }, select: { id: true } });
    await prisma.productImage.upsert({ where: { productId }, create: { productId, data }, update: { data } });
    response.json(await prisma.product.findUniqueOrThrow({ where: { id: productId }, include: productDetails }));
  }),
);

productsRouter.delete(
  "/:id/image",
  route(async (request, response) => {
    const productId = requireId(request, "Product");
    await prisma.productImage.deleteMany({ where: { productId } });
    response.json(await prisma.product.findUniqueOrThrow({ where: { id: productId }, include: productDetails }));
  }),
);

productsRouter.delete(
  "/:id",
  route(async (request, response) => {
    await prisma.product.delete({ where: { id: requireId(request, "Product") } });
    response.status(204).end();
  }),
);
