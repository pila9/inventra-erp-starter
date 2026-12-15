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

/**
 * Adds the ready-made answers. An answer staff already have (same first word) is kept as it is, and only the
 * ready-made words it is missing (such as Khmer ones) are added to it. Safe to press twice.
 */
helperBotAdminRouter.post(
  "/starter",
  route(async (_request, response) => {
    const existing = await prisma.botAnswer.findMany();
    let added = 0;
    let updated = 0;
    for (const starter of starterAnswers) {
      const words = cleanKeywords(starter.keywords);
      const mine = existing.find((answer) => cleanKeywords(answer.keywords).includes(words[0]));
      if (!mine) {
        await prisma.botAnswer.create({ data: { ...starter, keywords: words.join(", ") } });
        added += 1;
        continue;
      }
      const have = cleanKeywords(mine.keywords);
      const merged = [...have, ...words.filter((word) => !have.includes(word))].slice(0, 40);
      if (merged.length > have.length) {
        await prisma.botAnswer.update({ where: { id: mine.id }, data: { keywords: merged.join(", ") } });
        updated += 1;
      }
    }
    response.status(201).json({ added, updated, answers: await prisma.botAnswer.findMany({ orderBy: { id: "asc" } }) });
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
