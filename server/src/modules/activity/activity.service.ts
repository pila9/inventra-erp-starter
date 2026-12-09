import type { NextFunction, Request, Response } from "express";
import { prisma } from "../../lib/prisma.js";
import { currentUser } from "../../middleware/auth.js";
import { describeChange } from "./activity.describe.js";

export type ActivityEntry = {
  userId?: number | null;
  userName?: string;
  userEmail?: string;
  action: "SIGN_IN" | "SIGN_IN_FAILED" | "SIGN_OUT" | "ADD" | "EDIT" | "DELETE" | "ACTION";
  area: string;
  summary: string;
  ip?: string;
};

/** Writes one line to the activity log. A logging problem must never break the real action, so errors are swallowed. */
export async function logActivity(entry: ActivityEntry) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: entry.userId ?? null,
        userName: (entry.userName ?? "").slice(0, 120),
        userEmail: (entry.userEmail ?? "").slice(0, 160),
        action: entry.action,
        area: entry.area,
        summary: entry.summary.slice(0, 300),
        ip: (entry.ip ?? "").slice(0, 60),
      },
    });
  } catch (error) {
    console.error("Could not write the activity log:", error);
  }
}

const changingMethods = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/** For every signed-in change that succeeded, records who did it and what it was. Passwords and bodies are never stored. */
export async function recordActivity(request: Request, response: Response, next: NextFunction) {
  if (!changingMethods.has(request.method)) return next();
  const user = currentUser(response);
  const path = request.originalUrl.split("?")[0]!.replace(/^\/api/, "");
  const body: Record<string, unknown> =
    request.body && typeof request.body === "object" ? (request.body as Record<string, unknown>) : {};
  // Looked up now, because a deleted product is gone by the time the request finishes.
  const names = await lookUpNames(path).catch(() => ({}));
  response.on("finish", () => {
    if (response.statusCode >= 400) return;
    const change = describeChange(request.method, path, body, names);
    if (!change) return;
    void logActivity({
      userId: user.id,
      userName: user.fullName,
      userEmail: user.email,
      ...change,
      ip: request.ip,
    });
  });
  next();
}

/** The names of the product or order a request is about, so the log can say more than "#12". */
async function lookUpNames(path: string): Promise<{ product?: string; customer?: string }> {
  const product = /^\/products\/(\d+)(\/|$)/.exec(path);
  if (product) {
    const row = await prisma.product.findUnique({
      where: { id: Number(product[1]) },
      select: { name: true, sku: true },
    });
    return row ? { product: `${row.name} (${row.sku})` } : {};
  }
  const order = /^\/orders\/(\d+)(\/|$)/.exec(path);
  if (order) {
    const row = await prisma.salesOrder.findUnique({ where: { id: Number(order[1]) }, select: { customer: true } });
    return row ? { customer: row.customer } : {};
  }
  return {};
}
