import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { requireId, route, valid } from "../../lib/route.js";
import { parseCustomer } from "./customers.schema.js";

/** Mounted under /api/orders, so it needs the same permission as orders. */
export const customersRouter = Router();

customersRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await prisma.customer.findMany({ orderBy: { name: "asc" } }));
  }),
);

customersRouter.post(
  "/",
  route(async (request, response) => {
    const data = valid(parseCustomer(request.body));
    response.status(201).json(await prisma.customer.create({ data }));
  }),
);

customersRouter.patch(
  "/:id",
  route(async (request, response) => {
    const id = requireId(request, "Customer");
    const data = valid(parseCustomer(request.body));
    response.json(await prisma.customer.update({ where: { id }, data }));
  }),
);

customersRouter.delete(
  "/:id",
  route(async (request, response) => {
    await prisma.customer.delete({ where: { id: requireId(request, "Customer") } });
    response.status(204).end();
  }),
);
