import { Router } from "express";
import { requireId, route, valid } from "../../lib/route.js";
import { parseSalesOrder } from "./orders.schema.js";
import { createOrder, fulfillOrder, listOrders, setOrderPaid, transitionOrder } from "./orders.service.js";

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
