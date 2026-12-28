import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { requireId, route, valid } from "../../lib/route.js";
import { isPositiveInteger, isQuantity, isRecord } from "../../lib/validation.js";
import { fetchPublicImage } from "../../lib/publicImage.js";
import { draftFromPhoto } from "./products.ai.js";
import { parseProduct, parseProductImage, type ProductInput } from "./products.schema.js";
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

/** Most rows one spreadsheet upload may carry. */
const maxImportRows = 500;

/** Staff upload a spreadsheet: new SKUs become products, known SKUs are updated. Bad rows are skipped and listed. */
productsRouter.post(
  "/import",
  route(async (request, response) => {
    const rows = isRecord(request.body) ? request.body.rows : undefined;
    if (!Array.isArray(rows) || rows.length === 0) throw new HttpError(400, "The spreadsheet has no products.");
    if (rows.length > maxImportRows) throw new HttpError(400, `Upload up to ${maxImportRows} products at a time.`);

    const errors: { row: number; message: string }[] = [];
    const wanted = new Map<string, { row: number; data: ProductInput; raw: Record<string, unknown> }>();
    rows.forEach((raw, index) => {
      const row = index + 1;
      const parsed = parseProduct(raw);
      if (typeof parsed === "string") return void errors.push({ row, message: parsed });
      const key = parsed.sku.toLowerCase();
      if (wanted.has(key)) return void errors.push({ row, message: `SKU ${parsed.sku} appears twice in the file.` });
      wanted.set(key, { row, data: parsed, raw: raw as Record<string, unknown> });
    });

    const existing = await prisma.product.findMany({
      where: { sku: { in: [...wanted.values()].map((r) => r.data.sku) } },
    });
    const known = new Map(existing.map((product) => [product.sku.toLowerCase(), product.id]));
    let created = 0;
    let updated = 0;
    await prisma.$transaction(async (transaction) => {
      for (const { data, raw } of wanted.values()) {
        const id = known.get(data.sku.toLowerCase());
        if (id === undefined) {
          await transaction.product.create({ data });
          created += 1;
        } else {
          // A blank stock or incoming cell keeps the number the shop already has.
          const { stock, incoming, ...details } = data;
          await transaction.product.update({
            where: { id },
            data: {
              ...details,
              ...(raw.stock === undefined ? {} : { stock }),
              ...(raw.incoming === undefined ? {} : { incoming }),
            },
          });
          updated += 1;
        }
      }
    });
    errors.sort((a, b) => a.row - b.row);
    response.json({ created, updated, errors });
  }),
);

/** Downloads a product photo from a public link so the browser can shrink and save it. */
productsRouter.post(
  "/photo-from-link",
  route(async (request, response) => {
    const link = isRecord(request.body) ? request.body.url : undefined;
    if (typeof link !== "string" || !link.trim() || link.length > 2000)
      throw new HttpError(400, "Photo link is missing.");
    response.json({ data: await fetchPublicImage(link) });
  }),
);

/** Suggests a new product's details from its photo. Nothing is saved: staff check them and add the product. */
productsRouter.post(
  "/ai-draft",
  route(async (request, response) => {
    const { data } = valid(parseProductImage(request.body));
    response.json(await draftFromPhoto(data));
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
