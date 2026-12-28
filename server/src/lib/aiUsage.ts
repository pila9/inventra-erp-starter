import { config } from "../config.js";
import { prisma } from "./prisma.js";

/** The date in Cambodia (UTC+7), which is when the shop's day starts. */
export const todayInCambodia = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

/** Counts one AI question for today. False when the AI is off or today's `AI_DAILY_LIMIT` is used up. */
export async function takeAiTurn(): Promise<boolean> {
  const ai = config.ai;
  if (!ai) return false;
  const day = todayInCambodia();
  const used = await prisma.aiUsage.upsert({
    where: { day },
    create: { day, count: 1 },
    update: { count: { increment: 1 } },
  });
  return used.count <= ai.dailyLimit;
}
