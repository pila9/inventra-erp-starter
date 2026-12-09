import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { route } from "../../lib/route.js";

export const activityRouter = Router();

/** Lines per page. */
const pageSize = 50;

/** Admin only (checked in `middleware/auth.ts`). Newest first, with optional filters. */
activityRouter.get(
  "/",
  route(async (request, response) => {
    const { user, action, area, from, to } = request.query;
    const page = Math.max(1, Number(request.query.page) || 1);
    const day = (value: unknown, endOfDay: boolean) => {
      if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
      const date = new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}`);
      return Number.isNaN(date.getTime()) ? undefined : date;
    };
    const where = {
      ...(typeof user === "string" && user ? { userEmail: user.slice(0, 160) } : {}),
      ...(typeof action === "string" && action ? { action: action.slice(0, 20) } : {}),
      ...(typeof area === "string" && area ? { area: area.slice(0, 40) } : {}),
      ...(day(from, false) || day(to, true)
        ? {
            createdAt: {
              ...(day(from, false) ? { gte: day(from, false) } : {}),
              ...(day(to, true) ? { lte: day(to, true) } : {}),
            },
          }
        : {}),
    };
    const [items, total, people, areas] = await Promise.all([
      prisma.activityLog.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.activityLog.count({ where }),
      prisma.activityLog.groupBy({ by: ["userEmail", "userName"], where: { userEmail: { not: "" } } }),
      prisma.activityLog.groupBy({ by: ["area"] }),
    ]);
    response.json({
      items,
      total,
      pageSize,
      users: people.map((p) => ({ email: p.userEmail, name: p.userName })),
      areas: areas.map((a) => a.area).sort(),
    });
  }),
);
