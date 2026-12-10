import { createHash, randomBytes } from "node:crypto";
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

async function createSession(customerId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + lifetimeMs);
  await prisma.shopSession.create({ data: { tokenHash: tokenHash(token), customerId, expiresAt } });
  return token;
}

/** Signs the customer in (cookie) and returns the token, so the app can be given it too. */
export async function startShopSession(customerId: number, response: Response) {
  const token = await createSession(customerId);
  writeCookie(response, token, lifetimeMs / 1000);
  return token;
}

// Google and Facebook sign-in for the phone app. The app opens the browser with the SHA-256 of a secret it keeps
// ("challenge"). The browser is sent back to the app with a one-time code, never the session token. The app swaps
// the code for the token by also showing the secret, so an app that only caught the code is no use.
// The code is stored as a short-lived row in ShopSession. Its hash is built with ":", which a real token never has,
// so the row cannot be used as a sign-in token.
const handoffMs = 2 * 60 * 1000;
export const appChallengePattern = /^[A-Za-z0-9_-]{43}$/;
const handoffHash = (code: string, challenge: string) => tokenHash(`app-handoff:${code}:${challenge}`);
const challengeOf = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

export async function issueAppHandoff(customerId: number, challenge: string) {
  const code = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + handoffMs);
  await prisma.shopSession.create({ data: { tokenHash: handoffHash(code, challenge), customerId, expiresAt } });
  return code;
}

/** The real session token for a valid, unused code and its secret; null otherwise. The code works once. */
export async function redeemAppHandoff(code: string, verifier: string) {
  const hash = handoffHash(code, challengeOf(verifier));
  const row = await prisma.shopSession.findUnique({ where: { tokenHash: hash } });
  if (!row || row.expiresAt <= new Date()) return null;
  // Two requests with the same code: only the one that deletes the row wins.
  const { count } = await prisma.shopSession.deleteMany({ where: { id: row.id } });
  return count ? createSession(row.customerId) : null;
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
