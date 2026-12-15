import { Router } from "express";
import { requireId, route, valid } from "../../lib/route.js";
import { parsePromo } from "./promos.schema.js";
import { createPromo, deletePromo, listPromos, updatePromo } from "./promos.service.js";

/** Staff management of promo codes. Needs the promotions permission. */
export const promosRouter = Router();

promosRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await listPromos());
  }),
);

promosRouter.post(
  "/",
  route(async (request, response) => {
    response.status(201).json(await createPromo(valid(parsePromo(request.body))));
  }),
);

promosRouter.patch(
  "/:id",
  route(async (request, response) => {
    response.json(await updatePromo(requireId(request, "Promo code"), valid(parsePromo(request.body))));
  }),
);

promosRouter.delete(
  "/:id",
  route(async (request, response) => {
    await deletePromo(requireId(request, "Promo code"));
    response.status(204).end();
  }),
);
