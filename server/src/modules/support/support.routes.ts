import { Router } from "express";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { requireId, route, valid } from "../../lib/route.js";
import { isOneOf, isRecord } from "../../lib/validation.js";
import { parseSupportReply, parseSupportTicket, supportStatuses } from "./support.schema.js";

export const supportRouter = Router();

const ticketDetails = { replies: { orderBy: { createdAt: "asc" as const } } };

async function assertTicketExists(id: number) {
  const ticket = await prisma.supportTicket.findUnique({ where: { id }, select: { id: true } });
  if (!ticket) throw new HttpError(404, "Support ticket not found.");
}

supportRouter.get(
  "/tickets",
  route(async (_request, response) => {
    response.json(await prisma.supportTicket.findMany({ include: ticketDetails, orderBy: { updatedAt: "desc" } }));
  }),
);

supportRouter.post(
  "/tickets",
  route(async (request, response) => {
    const data = valid(parseSupportTicket(request.body));
    response.status(201).json(await prisma.supportTicket.create({ data, include: ticketDetails }));
  }),
);

supportRouter.patch(
  "/tickets/:id",
  route(async (request, response) => {
    const id = requireId(request, "Ticket");
    const status = isRecord(request.body) ? request.body.status : undefined;
    if (!isOneOf(supportStatuses, status)) {
      throw new HttpError(400, "Status must be Open, In Progress, or Resolved.");
    }
    await assertTicketExists(id);
    response.json(await prisma.supportTicket.update({ where: { id }, data: { status }, include: ticketDetails }));
  }),
);

supportRouter.post(
  "/tickets/:id/replies",
  route(async (request, response) => {
    const id = requireId(request, "Ticket");
    const { message } = valid(parseSupportReply(request.body));
    await assertTicketExists(id);
    const ticket = await prisma.supportTicket.update({
      where: { id },
      data: { updatedAt: new Date(), replies: { create: { author: "Support team", message } } },
      include: ticketDetails,
    });
    response.status(201).json(ticket);
  }),
);
