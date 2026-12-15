import { Router } from "express";
import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { enforceRateLimit } from "../../lib/rateLimit.js";
import { prisma } from "../../lib/prisma.js";
import { requireId, route, valid } from "../../lib/route.js";
import { cleanKeywords, parseBotAnswer } from "./helperbot.schema.js";
import { starterAnswers } from "./helperbot.starter.js";
import { botStatus, connectBot, handleUpdate, secretMatches, type TelegramUpdate } from "./helperbot.service.js";

/** Public: Telegram calls this with every message sent to the helper bot. Checked by a secret header. */
export const telegramWebhookRouter = Router();

telegramWebhookRouter.post(
  "/webhook",
  route(async (request, response) => {
    const helper = config.helperBot;
    if (!helper || !secretMatches(helper.token, request.get("x-telegram-bot-api-secret-token"))) {
      throw new HttpError(401, "Not allowed.");
    }
    const update = (request.body ?? {}) as TelegramUpdate;
    // Stop one chat from flooding the bot. Over the limit, Telegram still gets a quick "ok".
    const chat = update.message?.chat.id;
    try {
      if (chat !== undefined) enforceRateLimit(response, `helper-bot:${chat}`, "Too many messages.", 30);
      await handleUpdate(update);
    } catch (error) {
      if (!(error instanceof HttpError))
        console.error("Helper bot failed:", error instanceof Error ? error.name : "error");
    }
    response.json({ ok: true });
  }),
);

/** For staff with the Support permission: what the bot answers, and whether it is connected. */
export const helperBotAdminRouter = Router();

helperBotAdminRouter.get(
  "/",
  route(async (_request, response) => {
    const [status, answers] = await Promise.all([botStatus(), prisma.botAnswer.findMany({ orderBy: { id: "asc" } })]);
    response.json({ ...status, answers });
  }),
);

helperBotAdminRouter.post(
  "/connect",
  route(async (request, response) => {
    // The shop's own address when known (Vercel sets it), so a changed Host header cannot point the bot elsewhere.
    const known = config.adminUrl && URL.canParse(config.adminUrl) ? new URL(config.adminUrl).origin : "";
    const result = await connectBot(known || `${request.protocol}://${request.get("host")}`);
    if (!result.ok) throw new HttpError(400, result.message);
    response.json(await botStatus());
  }),
);

helperBotAdminRouter.post(
  "/answers",
  route(async (request, response) => {
    response.status(201).json(await prisma.botAnswer.create({ data: valid(parseBotAnswer(request.body)) }));
  }),
);

/** Adds the ready-made answers. Ones staff already have (same words) are skipped, so it is safe to press twice. */
helperBotAdminRouter.post(
  "/starter",
  route(async (_request, response) => {
    const existing = new Set((await prisma.botAnswer.findMany({ select: { keywords: true } })).map((a) => a.keywords));
    const missing = starterAnswers.filter((starter) => !existing.has(cleanKeywords(starter.keywords).join(", ")));
    for (const starter of missing) {
      await prisma.botAnswer.create({ data: { ...starter, keywords: cleanKeywords(starter.keywords).join(", ") } });
    }
    response
      .status(201)
      .json({ added: missing.length, answers: await prisma.botAnswer.findMany({ orderBy: { id: "asc" } }) });
  }),
);

helperBotAdminRouter.patch(
  "/answers/:id",
  route(async (request, response) => {
    const id = requireId(request, "Answer");
    const data = valid(parseBotAnswer(request.body));
    if (!(await prisma.botAnswer.findUnique({ where: { id }, select: { id: true } }))) {
      throw new HttpError(404, "Answer not found.");
    }
    response.json(await prisma.botAnswer.update({ where: { id }, data }));
  }),
);

helperBotAdminRouter.delete(
  "/answers/:id",
  route(async (request, response) => {
    const id = requireId(request, "Answer");
    await prisma.botAnswer.deleteMany({ where: { id } });
    response.status(204).end();
  }),
);
