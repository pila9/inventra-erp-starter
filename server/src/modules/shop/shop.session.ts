import { randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { tokenHash } from "../../lib/session.js";

// A different cookie and table from staff sessions: neither works as the other.
const cookieName = "inventra_shop";
const lifetimeMs = 30 * 24 * 60 * 60 * 1000;

// The website keeps the token in a cookie. The phone app sends it as "Authorization: Bearer <token>" instead,
// and asks for it with the header "X-Shop-Client: app".
const tokenPattern = /^[A-Za-z0-9_-]{20,100}$/;
export const shopTokenFrom = (request: Request) => {
  const bearer = /^Bearer (\S+)$/.exec(request.headers.authorization || "")?.[1];
  if (bearer) return tokenPattern.test(bearer) ? bearer : undefined;
  return new RegExp(`(?:^|;\\s*)${cookieName}=([A-Za-z0-9_-]+)`).exec(request.headers.cookie || "")?.[1];
};

/** The phone app cannot use cookies, so it is also given the token in the reply body. */
export const tokenForApp = (request: Request, token: string) =>
  request.headers["x-shop-client"] === "app" ? { token } : {};

function writeCookie(response: Response, token: string, maxAgeSeconds: number) {
  const secure = config.isProduction ? "; Secure" : "";
  // Appended, so social sign-in can also clear its own cookie in the same reply.
  response.append(
    "Set-Cookie",
    `${cookieName}=${token}; Path=/api/shop; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}${secure}`,
  );
}

/** Signs the customer in (cookie) and returns the token, so the app can be given it too. */
export async function startShopSession(customerId: number, response: Response) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + lifetimeMs);
  await prisma.shopSession.create({ data: { tokenHash: tokenHash(token), customerId, expiresAt } });
  writeCookie(response, token, lifetimeMs / 1000);
  return token;
}

export async function endShopSession(request: Request, response: Response) {
  const token = shopTokenFrom(request);
  if (token) await prisma.shopSession.deleteMany({ where: { tokenHash: tokenHash(token) } });
  writeCookie(response, "", 0);
}

/** The signed-in shop customer, or null. */
export async function findShopCustomer(request: Request) {
  const token = shopTokenFrom(request);
  if (!token) return null;
  const session = await prisma.shopSession.findUnique({
    where: { tokenHash: tokenHash(token) },
    include: { customer: true },
  });
  return session && session.expiresAt > new Date() ? session.customer : null;
}

export async function requireShopCustomer(request: Request) {
  const customer = await findShopCustomer(request);
  if (!customer) throw new HttpError(401, "Sign in to continue.");
  return customer;
}
