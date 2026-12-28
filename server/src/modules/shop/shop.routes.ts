import { config } from "../../config.js";
import { Router, type Request, type Response } from "express";
import { HttpError } from "../../lib/httpError.js";
import { roundMoney } from "../../lib/money.js";
import { sendImage } from "../../lib/image.js";
import { prisma } from "../../lib/prisma.js";
import { enforceRateLimit } from "../../lib/rateLimit.js";
import { requireId, route, valid } from "../../lib/route.js";
import { newOrderMessage, notifyOwner, supportMessage } from "../../lib/telegram.js";
import { isOneOf, isRecord, parseLineItems } from "../../lib/validation.js";
import { createOrder, priceItems } from "../orders/orders.service.js";
import { checkPromo } from "../promos/promos.service.js";
import { banks, findBankAccounts } from "../settings/banks.service.js";
import { findKhqr } from "../settings/khqr.service.js";
import { listSlides } from "../slides/slides.service.js";
import { parseSupportTicket } from "../support/support.schema.js";
import { shopAccountRouter } from "./shop.account.routes.js";
import { shopChatRouter } from "./shop.chat.routes.js";
import { maintenanceMessage, requireShopOpen } from "./shop.maintenance.js";
import { maxShopItems, maxShopQuantity, parseShopOrder, paywayMethod } from "./shop.schema.js";
import { requireShopCustomer } from "./shop.session.js";
import { shopSocialRouter } from "./shop.social.routes.js";

/**
 * The customer website's API. Everything here is PUBLIC: return only what any visitor may see,
 * never stock counts, other customers or internal records.
 */
export const shopRouter = Router();
shopRouter.use("/account", shopAccountRouter);
shopRouter.use("/auth", shopSocialRouter);
shopRouter.use("/chat", shopChatRouter);

const orderNumber = (id: number) => `SO-${String(id).padStart(5, "0")}`;

function limit(request: Request, response: Response, action: string) {
  enforceRateLimit(response, `shop-${action}:${request.ip || "unknown"}`, "Too many requests. Try again later.");
}

shopRouter.get(
  "/",
  route(async (_request, response) => {
    const [settings, khqr, bankAccounts, slides, products] = await Promise.all([
      prisma.appSettings.findUnique({ where: { id: 1 } }),
      findKhqr(),
      findBankAccounts(),
      listSlides((id) => `/api/shop/slides/${id}`, { active: true }, 8),
      prisma.product.findMany({
        where: { category: "Finished Good", shopCategory: { not: "" } },
        select: {
          id: true,
          name: true,
          sku: true,
          unitPrice: true,
          stock: true,
          shopCategory: true,
          size: true,
          color: true,
          description: true,
          image: { select: { updatedAt: true } },
        },
        orderBy: { name: "asc" },
      }),
    ]);
    response.json({
      maintenance: await maintenanceMessage(),
      slides,
      khqr: khqr && {
        name: khqr.name,
        imageUrl: `/api/shop/khqr?v=${khqr.updatedAt.getTime()}`,
        demo: config.shopPaymentsAreDemo,
      },
      banks: bankAccounts.map((account) => ({ ...account, demo: config.shopPaymentsAreDemo })),
      payway: config.payway && { test: config.payway.sandbox },
      social: { google: Boolean(config.social("google")), facebook: Boolean(config.social("facebook")) },
      business: {
        name: settings?.businessName || "My business",
        email: settings?.contactEmail || "",
        phone: settings?.phone || "",
        address: settings?.address || "",
        telegram: settings?.telegram || "",
        whatsapp: settings?.whatsapp || "",
        facebook: settings?.facebook || "",
      },
      products: products.map(({ stock, image, ...product }) => ({
        ...product,
        available: stock > 0,
        // The version changes with the photo, so browsers can cache it for a long time.
        imageUrl: image ? `/api/shop/images/${product.id}?v=${image.updatedAt.getTime()}` : null,
      })),
    });
  }),
);

shopRouter.get(
  "/images/:id",
  route(async (request, response) => {
    const productId = requireId(request, "Product");
    const image = await prisma.productImage.findUnique({ where: { productId } });
    if (!image) throw new HttpError(404, "Photo not found.");
    sendImage(response, image.data, "public, max-age=31536000, immutable");
  }),
);

shopRouter.get(
  "/slides/:id",
  route(async (request, response) => {
    const id = requireId(request, "Slide");
    // Hidden slides may announce things that are not public yet.
    const slide = await prisma.shopSlide.findFirst({ where: { id, active: true } });
    if (!slide) throw new HttpError(404, "Picture not found.");
    // Not cached for long, so hiding a slide takes effect.
    sendImage(response, slide.image, "public, max-age=3600");
  }),
);

shopRouter.get(
  "/khqr",
  route(async (_request, response) => {
    const khqr = await findKhqr();
    if (!khqr) throw new HttpError(404, "KHQR payment is not available.");
    // Never cached: customers must not pay to a replaced code.
    sendImage(response, khqr.image, "no-store");
  }),
);

shopRouter.post(
  "/orders",
  route(async (request, response) => {
    limit(request, response, "order");
    await requireShopOpen();
    const account = await requireShopCustomer(request);
    const body = isRecord(request.body) ? request.body : {};
    // Name and email come from the account, not from the browser. Phone accounts have no email.
    const input = valid(parseShopOrder({ ...body, customer: account.name, email: account.email ?? "" }));
    if (body.payment === "KHQR" && !(await findKhqr())) {
      throw new HttpError(400, "KHQR payment is not available. Choose another way to pay.");
    }
    if (isOneOf(banks, body.payment) && !(await findBankAccounts()).some(({ bank }) => bank === body.payment)) {
      throw new HttpError(400, `${body.payment} payment is not available. Choose another way to pay.`);
    }
    if (body.payment === paywayMethod && !config.payway) {
      throw new HttpError(400, "ABA PayWay is not available. Choose another way to pay.");
    }
    try {
      const order = await createOrder({ ...input, shopCustomerId: account.id });
      const delivery = { phone: String(body.phone).trim(), address: String(body.address).trim() };
      const note = typeof body.notes === "string" ? body.notes.trim() : "";
      await notifyOwner(newOrderMessage(order, { ...delivery, payment: String(body.payment), note }));
      // Remember the delivery details for next time.
      await prisma.shopCustomer.update({ where: { id: account.id }, data: delivery });
      response.status(201).json({
        id: order.id,
        orderNumber: orderNumber(order.id),
        totalAmount: order.totalAmount,
        discountCode: order.discountCode,
        discountAmount: order.discountAmount,
      });
    } catch (error) {
      // The staff message includes the stock count.
      if (error instanceof HttpError && error.status === 409) {
        throw new HttpError(409, "We do not have enough stock for that quantity. Try ordering fewer.");
      }
      throw error;
    }
  }),
);

/** Tells the customer what a promo code would take off their bag. Nothing is counted until an order is placed. */
shopRouter.post(
  "/promo/check",
  route(async (request, response) => {
    // Looser than ordering, because the bag checks again whenever its quantities change, but still slow for guessers.
    enforceRateLimit(
      response,
      `shop-promo:${request.ip || "unknown"}`,
      "Too many tries. Please wait a few minutes.",
      30,
    );
    const account = await requireShopCustomer(request);
    const { code, items } = isRecord(request.body) ? request.body : { code: "", items: [] };
    if (typeof code !== "string" || !code.trim()) throw new HttpError(400, "Enter a promo code.");
    if (code.trim().length > 60) throw new HttpError(400, "That promo code is not valid. Check it and try again.");
    const lines = valid(
      parseLineItems(items, "quantity", {
        count: "Your bag is empty.",
        shape: "Each item must be an object.",
        product: "Each item must reference a valid product.",
        quantity: "Quantities must be positive whole numbers.",
        duplicate: "A product may only appear once.",
      }),
    );
    if (lines.length > maxShopItems || lines.some((line) => line.quantity > maxShopQuantity)) {
      throw new HttpError(400, "Your bag is too big for a promo code check.");
    }
    const result = await prisma.$transaction(async (transaction) => {
      const { subtotal } = await priceItems(transaction, lines, false);
      const { promo, discount } = await checkPromo(transaction, code, subtotal, account.id);
      return { code: promo.code, type: promo.type, value: promo.value, subtotal, discount };
    });
    response.json({ ...result, total: roundMoney(Math.max(0, result.subtotal - result.discount)) });
  }),
);

shopRouter.post(
  "/messages",
  route(async (request, response) => {
    limit(request, response, "message");
    const { name, email, phone, telegram, subject, message } = isRecord(request.body) ? request.body : {};
    const data = valid(
      parseSupportTicket({
        requester: name,
        email,
        phone,
        telegram,
        subject,
        category: "GENERAL",
        description: message,
      }),
    );
    const ticket = await prisma.supportTicket.create({ data });
    // Tell the owner on Telegram so no one waits for someone to open admin. Never fails the customer.
    await notifyOwner(supportMessage(ticket));
    response.status(201).json({ received: true });
  }),
);
