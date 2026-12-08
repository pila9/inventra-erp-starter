import { randomBytes } from "node:crypto";
import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { enforceRateLimit, resetRateLimit } from "../../lib/rateLimit.js";
import { route, valid } from "../../lib/route.js";
import { isRecord } from "../../lib/validation.js";
import { salesOrderDetails } from "../orders/orders.service.js";
import { parseRegistration } from "./shop.schema.js";
import { endShopSession, findShopCustomer, requireShopCustomer, startShopSession } from "./shop.session.js";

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
      include: salesOrderDetails,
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
        items: order.items.map(({ id, productName, quantity }) => ({ id, productName, quantity })),
      })),
    );
  }),
);
