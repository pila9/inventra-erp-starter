import { randomBytes } from "node:crypto";
import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { enforceRateLimit, resetRateLimit } from "../../lib/rateLimit.js";
import { route, valid } from "../../lib/route.js";
import { tokenHash } from "../../lib/session.js";
import { isRecord } from "../../lib/validation.js";
import { minShopPasswordLength, parseProfile, parseRegistration } from "./shop.schema.js";
import {
  endShopSession,
  findShopCustomer,
  requireShopCustomer,
  shopTokenFrom,
  startShopSession,
} from "./shop.session.js";

export const shopAccountRouter = Router();

// Verified when the email is unknown, so response time does not reveal which accounts exist.
const dummyPasswordHash = hashPassword(randomBytes(32).toString("hex"));

type Customer = { name: string; email: string; phone: string; address: string };
const present = ({ name, email, phone, address }: Customer) => ({ name, email, phone, address });

shopAccountRouter.get(
  "/",
  route(async (request, response) => {
    const customer = await findShopCustomer(request);
    response.json({ customer: customer && present(customer) });
  }),
);

shopAccountRouter.patch(
  "/",
  route(async (request, response) => {
    const { id } = await requireShopCustomer(request);
    const data = valid(parseProfile(request.body));
    const customer = await prisma.shopCustomer.update({ where: { id }, data });
    response.json({ customer: present(customer) });
  }),
);

shopAccountRouter.post(
  "/password",
  route(async (request, response) => {
    const { id, passwordHash } = await requireShopCustomer(request);
    const key = `shop-password:${id}`;
    enforceRateLimit(response, key, "Too many password attempts. Try again later.");
    const { currentPassword, newPassword } = isRecord(request.body) ? request.body : {};
    if (typeof currentPassword !== "string" || currentPassword.length > 128) {
      throw new HttpError(400, "Enter your current password.");
    }
    if (typeof newPassword !== "string" || newPassword.length < minShopPasswordLength || newPassword.length > 128) {
      throw new HttpError(400, `Password must be between ${minShopPasswordLength} and 128 characters.`);
    }
    if (!(await verifyPassword(currentPassword, passwordHash))) {
      throw new HttpError(400, "Current password is incorrect.");
    }
    await prisma.$transaction([
      prisma.shopCustomer.update({ where: { id }, data: { passwordHash: await hashPassword(newPassword) } }),
      // Sign out every other device.
      prisma.shopSession.deleteMany({
        where: { customerId: id, tokenHash: { not: tokenHash(shopTokenFrom(request)!) } },
      }),
    ]);
    resetRateLimit(key);
    response.status(204).end();
  }),
);

shopAccountRouter.post(
  "/register",
  route(async (request, response) => {
    enforceRateLimit(response, `shop-register:${request.ip}`, "Too many attempts. Try again later.");
    const { password, ...details } = valid(parseRegistration(request.body));
    if (await prisma.shopCustomer.findUnique({ where: { email: details.email } })) {
      throw new HttpError(409, "That email already has an account. Sign in instead.");
    }
    const customer = await prisma.shopCustomer.create({
      data: { ...details, passwordHash: await hashPassword(password) },
    });
    await startShopSession(customer.id, response);
    response.status(201).json({ customer: present(customer) });
  }),
);

shopAccountRouter.post(
  "/login",
  route(async (request, response) => {
    const key = `shop-login:${request.ip}`;
    enforceRateLimit(response, key, "Too many sign-in attempts. Try again later.");
    const { email, password } = isRecord(request.body) ? request.body : {};
    if (typeof email !== "string" || typeof password !== "string" || password.length > 128) {
      throw new HttpError(400, "Enter your email address and password.");
    }
    const customer = await prisma.shopCustomer.findUnique({ where: { email: email.trim().toLowerCase() } });
    const matches = await verifyPassword(password, customer?.passwordHash ?? (await dummyPasswordHash));
    // 400, not 401: nobody's session has ended.
    if (!customer || !matches) throw new HttpError(400, "Email or password is incorrect.");
    resetRateLimit(key);
    await startShopSession(customer.id, response);
    response.json({ customer: present(customer) });
  }),
);

shopAccountRouter.post(
  "/logout",
  route(async (request, response) => {
    await endShopSession(request, response);
    response.status(204).end();
  }),
);

shopAccountRouter.get(
  "/orders",
  route(async (request, response) => {
    const { id } = await requireShopCustomer(request);
    // Matched by account, never by email: nobody has proved they own an address.
    const orders = await prisma.salesOrder.findMany({
      where: { shopCustomerId: id },
      include: {
        items: {
          orderBy: { id: "asc" },
          include: { product: { select: { shopCategory: true, image: { select: { updatedAt: true } } } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    response.json(
      orders.map((order) => ({
        id: order.id,
        orderNumber: `SO-${String(order.id).padStart(5, "0")}`,
        status: order.status,
        createdAt: order.createdAt,
        totalAmount: order.totalAmount,
        paid: Boolean(order.paidAt),
        payByKhqr: Boolean(order.notes?.split("\n").includes("Payment: KHQR")),
        items: order.items.map(({ id, productId, productName, quantity, unitPrice, product }) => ({
          id,
          productName,
          quantity,
          // The price paid when ordering, which may differ from today's price.
          unitPrice,
          category: product.shopCategory,
          imageUrl: product.image ? `/api/shop/images/${productId}?v=${product.image.updatedAt.getTime()}` : null,
        })),
      })),
    );
  }),
);
