import { Router } from "express";
import { requireId, route, valid } from "../../lib/route.js";
import { parseProductionOrder } from "./production.schema.js";
import {
  cancelProductionOrder,
  completeProductionOrder,
  createProductionOrder,
  listProductionOrders,
} from "./production.service.js";

export const productionRouter = Router();

productionRouter.get(
  "/orders",
  route(async (_request, response) => {
    response.json(await listProductionOrders());
  }),
);

productionRouter.post(
  "/orders",
  route(async (request, response) => {
    response.status(201).json(await createProductionOrder(valid(parseProductionOrder(request.body))));
  }),
);

productionRouter.post(
  "/orders/:id/complete",
  route(async (request, response) => {
    response.json(await completeProductionOrder(requireId(request, "Production order")));
  }),
);

productionRouter.post(
  "/orders/:id/cancel",
  route(async (request, response) => {
    response.json(await cancelProductionOrder(requireId(request, "Production order")));
  }),
);
