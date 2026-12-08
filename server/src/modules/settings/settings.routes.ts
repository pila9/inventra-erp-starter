import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { route, valid } from "../../lib/route.js";
import { parseAppSettings } from "./settings.schema.js";

export const settingsRouter = Router();

settingsRouter.get(
  "/",
  route(async (_request, response) => {
    response.json(await prisma.appSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} }));
  }),
);

settingsRouter.patch(
  "/",
  route(async (request, response) => {
    const input = valid(parseAppSettings(request.body));
    response.json(await prisma.appSettings.upsert({ where: { id: 1 }, create: { id: 1, ...input }, update: input }));
  }),
);
