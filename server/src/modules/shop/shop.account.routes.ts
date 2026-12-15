import { randomBytes } from "node:crypto";
import { Router, type Request } from "express";
import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { enforceRateLimit, resetRateLimit } from "../../lib/rateLimit.js";
import { requireId, route, valid } from "../../lib/route.js";
import { notifyOwner, paymentMessage } from "../../lib/telegram.js";
import { tokenHash } from "../../lib/session.js";
import { isRecord } from "../../lib/validation.js";
import { parseRefundText } from "../orders/orders.schema.js";
import { paymentQr, settlePayment } from "../payments/payway.service.js";
import {
  minShopPasswordLength,
  normalizePhone,
  parsePaymentRef,
  parseProfile,
  parseRegistration,
  paymentMethodOf,
  paywayMethod,
} from "./shop.schema.js";
import {
  endShopSession,
  findShopCustomer,
  requireShopCustomer,
  shopTokenFrom,
  startShopSession,
  tokenForApp,
} from "./shop.session.js";

export const shopAccountRouter = Router();

// Verified when the account is unknown, so response time does not reveal which accounts exist.
const dummyPasswordHash = hashPassword(randomBytes(32).toString("hex"));

type Customer = {
  name: string;
  email: string | null;
  loginPhone: string | null;
  googleId: string | null;
  facebookId: string | null;
  passwordHash: string;
  phone: string;
  address: string;
};
const present = ({ name, email, loginPhone, googleId, facebookId, passwordHash, phone, address }: Customer) => {
  const connected = [googleId && "Google", facebookId && "Facebook"].filter(Boolean);
  return {
    name,
    email: email ?? "",
    phone,
    address,
    ...(loginPhone && { loginPhone }),
    // Without a password, the customer signs in with Google or Facebook.
    ...(!passwordHash && { social: googleId ? "Google" : "Facebook" }),
    ...(connected.length && { connected }),
  };
};

/** Paid ahead from a bank app, as opposed to cash at the door. */
const paysByBank = (notes: string | null) => !["", "Cash on delivery"].includes(paymentMethodOf(notes));

/** Money may have changed hands: staff saw it, the customer could have sent it, or the goods arrived. */
function canRequestRefund(order: {
  paidAt: Date | null;
  notes: string | null;
  status: string;
  refundedAt: Date | null;
  refundRequest: string;
}) {
  if (order.refundedAt || order.refundRequest) return false;
  return Boolean(order.paidAt) || paysByBank(order.notes) || order.status === "FULFILLED";
}

/** The customer may say they paid until staff have confirmed it or given the money back. */
function canSendPaymentRef(order: {
  paidAt: Date | null;
  refundedAt: Date | null;
  notes: string | null;
  status: string;
}) {
  // PayWay confirms itself, so there is no number to type.
  if (paymentMethodOf(order.notes) === paywayMethod) return false;
  return !order.paidAt && !order.refundedAt && order.status !== "CANCELLED" && paysByBank(order.notes);
}

function canPayWithPayway(order: Parameters<typeof canSendPaymentRef>[0] & { paymentRef: string }) {
  if (order.paidAt || order.refundedAt || order.status === "CANCELLED") return false;
  // A reference means money already arrived and staff are looking at it.
  return Boolean(config.payway) && !order.paymentRef && paymentMethodOf(order.notes) === paywayMethod;
}

/** The signed-in customer's own order, or 404. */
async function ownOrder(request: Request) {
  const { id: shopCustomerId } = await requireShopCustomer(request);
  const order = await prisma.salesOrder.findFirst({ where: { id: requireId(request, "Order"), shopCustomerId } });
  if (!order) throw new HttpError(404, "Order not found.");
  return order;
}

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
    const { email, loginPhone } = details;
    if (await prisma.shopCustomer.findUnique({ where: email ? { email } : { loginPhone: loginPhone! } })) {
      const used = email ? "That email" : "That phone number";
      throw new HttpError(409, `${used} already has an account. Sign in instead.`);
    }
    const customer = await prisma.shopCustomer.create({
      data: { ...details, passwordHash: await hashPassword(password) },
    });
    const token = await startShopSession(customer.id, response);
    response.status(201).json({ customer: present(customer), ...tokenForApp(request, token) });
  }),
);

shopAccountRouter.post(
  "/login",
  route(async (request, response) => {
    const key = `shop-login:${request.ip}`;
    enforceRateLimit(response, key, "Too many sign-in attempts. Try again later.");
    // "email" is still read for shop pages opened before phone sign-in was added.
    const { login, email, password } = isRecord(request.body) ? request.body : {};
    const typed = typeof login === "string" ? login : email;
    if (typeof typed !== "string" || typeof password !== "string" || password.length > 128) {
      throw new HttpError(400, "Enter your phone number or email, and your password.");
    }
    const loginPhone = normalizePhone(typed);
    const customer = await prisma.shopCustomer.findUnique({
      where: loginPhone ? { loginPhone } : { email: typed.trim().toLowerCase() },
    });
    const matches = await verifyPassword(password, customer?.passwordHash || (await dummyPasswordHash));
    // 400, not 401: nobody's session has ended.
    if (!customer || !matches) throw new HttpError(400, "Phone number, email or password is incorrect.");
    resetRateLimit(key);
    const token = await startShopSession(customer.id, response);
    response.json({ customer: present(customer), ...tokenForApp(request, token) });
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
        discountCode: order.discountCode,
        discountAmount: order.discountAmount,
        paid: Boolean(order.paidAt),
        paymentIssue: order.paymentIssue,
        canRequestRefund: canRequestRefund(order),
        refundRequest: order.refundRequest,
        refundReply: order.refundReply,
        refund: order.refundedAt
          ? { date: order.refundedAt, amount: order.refundAmount, note: order.refundNote }
          : null,
        payMethod: paymentMethodOf(order.notes),
        canSendPaymentRef: canSendPaymentRef(order),
        canPayWithPayway: canPayWithPayway(order),
        paymentRef: order.paymentRef,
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

shopAccountRouter.post(
  "/orders/:id/refund-request",
  route(async (request, response) => {
    const { id: shopCustomerId } = await requireShopCustomer(request);
    const id = requireId(request, "Order");
    const { message } = valid(parseRefundText(request.body));
    // Looked up by owner too, so one customer cannot touch another's order.
    const order = await prisma.salesOrder.findFirst({ where: { id, shopCustomerId } });
    if (!order) throw new HttpError(404, "Order not found.");
    if (!canRequestRefund(order)) throw new HttpError(409, "A refund cannot be requested for this order.");
    await prisma.salesOrder.update({ where: { id }, data: { refundRequest: message } });
    response.status(204).end();
  }),
);

shopAccountRouter.post(
  "/orders/:id/payment-sent",
  route(async (request, response) => {
    const { id: shopCustomerId } = await requireShopCustomer(request);
    const id = requireId(request, "Order");
    const { paymentRef } = valid(parsePaymentRef(request.body));
    const order = await prisma.salesOrder.findFirst({ where: { id, shopCustomerId } });
    if (!order) throw new HttpError(404, "Order not found.");
    if (!canSendPaymentRef(order)) throw new HttpError(409, "This order is not waiting for a bank payment.");
    // A new number answers any earlier problem, so staff check again.
    await prisma.salesOrder.update({ where: { id }, data: { paymentRef, paymentIssue: "" } });
    if (paymentRef !== order.paymentRef) {
      const title = `💬 Customer says they paid (${paymentMethodOf(order.notes)}). Check your bank.`;
      await notifyOwner(paymentMessage(title, order, paymentRef));
    }
    response.status(204).end();
  }),
);

shopAccountRouter.post(
  "/orders/:id/payway",
  route(async (request, response) => {
    const order = await ownOrder(request);
    if (!canPayWithPayway(order)) throw new HttpError(409, "This order is not waiting for an ABA PayWay payment.");
    enforceRateLimit(response, `shop-payway:${order.shopCustomerId}`, "Too many attempts. Try again later.");
    response.json(await paymentQr(order));
  }),
);

shopAccountRouter.post(
  "/orders/:id/payway/check",
  route(async (request, response) => {
    const order = await ownOrder(request);
    response.json({ paid: await settlePayment(order) });
  }),
);
