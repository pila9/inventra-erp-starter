import type { Response } from "express";
import type { AccessModule } from "../constants/access.js";
import { HttpError } from "../lib/httpError.js";
import { prisma } from "../lib/prisma.js";
import { route } from "../lib/route.js";
import { clearSessionCookie, sessionTokenFromRequest, tokenHash } from "../lib/session.js";
import { presentUser, userDetails, type PublicUser } from "../modules/users/users.presenter.js";

/** URL prefix → module permission needed. Add a line here for every new protected module. */
const modulePrefixes: [string, AccessModule][] = [
  ["/api/products", "INVENTORY"],
  ["/api/production", "PRODUCTION"],
  ["/api/orders", "ORDERS"],
  ["/api/promos", "PROMOTIONS"],
  ["/api/reports", "REPORTS"],
  ["/api/users", "USER_ACCESS"],
  ["/api/activity", "USER_ACCESS"],
  ["/api/support", "SUPPORT"],
  ["/api/settings", "SETTINGS"],
];

/** The signed-in user. Only call this behind `requireAuthentication`. */
export function currentUser(response: Response): PublicUser {
  return response.locals.authUser as PublicUser;
}

export const requireAuthentication = route(async (request, response, next) => {
  const token = sessionTokenFromRequest(request);
  if (!token) throw new HttpError(401, "Sign in to continue.");

  const session = await prisma.authSession.findUnique({
    where: { tokenHash: tokenHash(token) },
    include: { user: { include: userDetails } },
  });
  if (!session || session.expiresAt <= new Date() || session.user.status !== "ACTIVE" || !session.user.passwordHash) {
    if (session) await prisma.authSession.deleteMany({ where: { id: session.id } });
    clearSessionCookie(response);
    throw new HttpError(401, "Your session has expired. Please sign in again.");
  }
  response.locals.authUser = presentUser(session.user);
  next();
});

export const requireModulePermission = route(async (request, response, next) => {
  const requestPath = request.originalUrl.split("?")[0];
  const requiredModule = modulePrefixes.find(
    ([prefix]) => requestPath === prefix || requestPath.startsWith(`${prefix}/`),
  )?.[1];
  const user = currentUser(response) as PublicUser | undefined;
  if (!user) throw new HttpError(401, "Sign in to continue.");
  if (requiredModule && !user.permissions[requiredModule]) {
    throw new HttpError(403, "You do not have permission to access this module.");
  }
  if (requiredModule === "USER_ACCESS" && user.role !== "ADMIN") {
    throw new HttpError(403, "Only administrator accounts can manage team access.");
  }
  next();
});
