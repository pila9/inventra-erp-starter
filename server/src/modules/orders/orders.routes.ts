import { Router } from "express";
import { requireId, route, valid } from "../../lib/route.js";
import { settlePayment } from "../payments/payway.service.js";
import { parsePaymentIssue, parseRefund, parseRefundText, parseSalesOrder } from "./orders.schema.js";
import {
  createOrder,
  findOrder,
  declineRefund,
  fulfillOrder,
  listOrders,
  recordRefund,
  removeRefund,
  setOrderPaid,
  setPaymentIssue,
  transitionOrder,
} from "./orders.service.js";

export const ordersRouter = Router();

ordersRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await listOrders());
  }),
);

ordersRouter.post(
  "/",
  route(async (request, response) => {
    response.status(201).json(await createOrder(valid(parseSalesOrder(request.body))));
  }),
);

ordersRouter.post(
  "/:id/process",
  route(async (request, response) => {
    const id = requireId(request, "Order");
    response.json(await transitionOrder(id, ["OPEN"], "PROCESSING", "Only open orders can be moved to processing."));
  }),
);

ordersRouter.post(
  "/:id/fulfill",
  route(async (request, response) => {
    response.json(await fulfillOrder(requireId(request, "Order")));
  }),
);

ordersRouter.post(
  "/:id/cancel",
  route(async (request, response) => {
    const id = requireId(request, "Order");
    response.json(
      await transitionOrder(
        id,
        ["OPEN", "PROCESSING"],
        "CANCELLED",
        "Only open or processing orders can be cancelled.",
      ),
    );
  }),
);

ordersRouter.post(
  "/:id/pay",
  route(async (request, response) => {
    response.json(await setOrderPaid(requireId(request, "Order"), true));
  }),
);

ordersRouter.post(
  "/:id/unpay",
  route(async (request, response) => {
    response.json(await setOrderPaid(requireId(request, "Order"), false));
  }),
);

ordersRouter.post(
  "/:id/payment-issue",
  route(async (request, response) => {
    const { message } = valid(parsePaymentIssue(request.body));
    response.json(await setPaymentIssue(requireId(request, "Order"), message));
  }),
);

ordersRouter.post(
  "/:id/refund",
  route(async (request, response) => {
    response.json(await recordRefund(requireId(request, "Order"), valid(parseRefund(request.body))));
  }),
);

ordersRouter.delete(
  "/:id/refund",
  route(async (request, response) => {
    response.json(await removeRefund(requireId(request, "Order")));
  }),
);

ordersRouter.post(
  "/:id/refund-decline",
  route(async (request, response) => {
    const { message } = valid(parseRefundText(request.body));
    response.json(await declineRefund(requireId(request, "Order"), message));
  }),
);

/** For when the customer paid but closed the page before the shop heard about it. */
ordersRouter.post(
  "/:id/payway-check",
  route(async (request, response) => {
    const id = requireId(request, "Order");
    await settlePayment(await findOrder(id));
    response.json(await findOrder(id));
  }),
);
