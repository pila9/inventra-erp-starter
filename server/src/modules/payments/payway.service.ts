import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { notifyOwner, paymentMessage } from "../../lib/telegram.js";
import { checkTransaction, createQr, qrLifetimeMinutes } from "./payway.api.js";

type Order = {
  id: number;
  customer: string;
  totalAmount: number;
  paidAt: Date | null;
  paymentRef: string;
  status: string;
};

/** Asks PayWay about the order's QR and records what it says. Returns whether the order is now paid. */
export async function settlePayment(order: Order) {
  if (order.paidAt) return true;
  const payment = await prisma.paywayPayment.findUnique({ where: { orderId: order.id } });
  if (!payment) return false;
  const { paid } = await checkTransaction(payment.tranId);
  if (!paid) return false;

  const paymentRef = `PayWay ${paid.approval || payment.tranId}`;
  const complete = paid.currency === "USD" && paid.amount >= order.totalAmount - 0.001;
  // Money for a cancelled order or of the wrong amount needs a person, so it is noted but not marked paid.
  const changed = await prisma.salesOrder.updateMany({
    where: { id: order.id, paidAt: null, refundedAt: null },
    data: complete
      ? { paymentRef, paymentIssue: "", ...(order.status !== "CANCELLED" && { paidAt: new Date() }) }
      : { paymentRef, paymentIssue: "The amount we received is different from your order total. Please contact us." },
  });
  const nowPaid = changed.count === 1 && complete && order.status !== "CANCELLED";
  // Checks repeat, so money that needs a person is only announced the first time its reference is seen.
  if (nowPaid || (changed.count === 1 && order.paymentRef !== paymentRef)) {
    const title = nowPaid ? "✅ Payment received (ABA PayWay)" : "⚠️ PayWay payment needs checking";
    await notifyOwner(paymentMessage(title, order, paymentRef));
  }
  return nowPaid;
}

/** The QR to show for an unpaid order. A QR is reused until it expires, so no payment goes unnoticed. */
export async function paymentQr(order: Order) {
  const existing = await prisma.paywayPayment.findUnique({ where: { orderId: order.id } });
  // A minute's margin, so the customer is not handed a code about to expire.
  if (existing && existing.expiresAt.getTime() - Date.now() > 60_000) return present(existing);
  // Last look at the old code before it is forgotten.
  if (existing && (await settlePayment(order))) throw new HttpError(409, "This order is already paid.");

  const tranId = `SO${order.id}T${Date.now().toString(36)}`;
  const data = {
    tranId,
    ...(await createQr(tranId, order.totalAmount)),
    expiresAt: new Date(Date.now() + qrLifetimeMinutes * 60_000),
  };
  return present(
    await prisma.paywayPayment.upsert({
      where: { orderId: order.id },
      create: { orderId: order.id, ...data },
      update: data,
    }),
  );
}

function present({ qrImage, deeplink, expiresAt }: { qrImage: string; deeplink: string; expiresAt: Date }) {
  return { qrImage, deeplink, expiresAt, test: Boolean(config.payway?.sandbox) };
}
