import { Router, type Response } from "express";
import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { route, valid } from "../../lib/route.js";
import { isRecord, type Parsed } from "../../lib/validation.js";
import { currentUser } from "../../middleware/auth.js";
import { parseProductImage } from "../products/products.schema.js";
import { findKhqr } from "./khqr.service.js";

/** The business's KHQR payment code. Needs the settings permission; only an admin may change it. */
export const khqrRouter = Router();

function parseKhqr(value: unknown): Parsed<{ name: string; image: string }> {
  const { name, image } = isRecord(value) ? value : {};
  if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
    return "Enter the account name customers will see when they scan.";
  }
  const picture = parseProductImage({ data: image });
  return typeof picture === "string" ? picture : { name: name.trim(), image: picture.data };
}

const isAdmin = (response: Response) => currentUser(response).role === "ADMIN";

/** Money goes to whoever owns this code, so a manager must not be able to swap it. */
function requireAdmin(response: Response) {
  if (!isAdmin(response)) throw new HttpError(403, "Only an admin can change the payment code.");
}

const present = async (response: Response) => {
  const khqr = await findKhqr();
  return {
    khqr: khqr && { name: khqr.name, image: khqr.image },
    demo: config.shopPaymentsAreDemo,
    canChange: isAdmin(response),
  };
};

khqrRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await present(response));
  }),
);

khqrRouter.put(
  "/",
  route(async (request, response) => {
    requireAdmin(response);
    const data = valid(parseKhqr(request.body));
    await prisma.paymentQr.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
    response.json(await present(response));
  }),
);

khqrRouter.delete(
  "/",
  route(async (_request, response) => {
    requireAdmin(response);
    await prisma.paymentQr.deleteMany();
    response.json(await present(response));
  }),
);
