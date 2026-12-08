import { Router } from "express";
import { config } from "../../config.js";
import { prisma } from "../../lib/prisma.js";
import { route, valid } from "../../lib/route.js";
import { isRecord, type Parsed } from "../../lib/validation.js";
import { parseProductImage } from "../products/products.schema.js";
import { findKhqr } from "./khqr.service.js";

/** The business's KHQR payment code. Needs the settings permission. */
export const khqrRouter = Router();

function parseKhqr(value: unknown): Parsed<{ name: string; image: string }> {
  const { name, image } = isRecord(value) ? value : {};
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
    return "Enter the account name customers will see when they scan.";
  }
  const picture = parseProductImage({ data: image });
  return typeof picture === "string" ? picture : { name: name.trim(), image: picture.data };
}

const present = async () => {
  const khqr = await findKhqr();
  return { khqr: khqr && { name: khqr.name, image: khqr.image }, hiddenFromShop: config.shopPaymentsLocked };
};

khqrRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await present());
  }),
);

khqrRouter.put(
  "/",
  route(async (request, response) => {
    const data = valid(parseKhqr(request.body));
    await prisma.paymentQr.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
    response.json(await present());
  }),
);

khqrRouter.delete(
  "/",
  route(async (_request, response) => {
    await prisma.paymentQr.deleteMany();
    response.json(await present());
  }),
);
