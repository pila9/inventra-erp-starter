import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";
import { enforceRateLimit } from "../../lib/rateLimit.js";
import { route } from "../../lib/route.js";
import { isOneOf } from "../../lib/validation.js";
import { findShopCustomer, startShopSession } from "./shop.session.js";
import { authorizeUrl, fetchProfile, socialProviders, type SocialProfile, type SocialProvider } from "./shop.social.js";

export const shopSocialRouter = Router();

const stateCookie = "inventra_shop_state";

// Lax, not Strict: the browser must send it when Google or Facebook sends the customer back.
function writeState(response: Response, value: string, maxAgeSeconds: number) {
  const secure = config.isProduction ? "; Secure" : "";
  response.append(
    "Set-Cookie",
    `${stateCookie}=${value}; Path=/api/shop/auth; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`,
  );
}

/**
 * Connecting is started by a signed-in customer, but the browser comes back from Facebook or Google without
 * the sign-in cookie. So who started it travels in the state cookie, signed with the provider's secret
 * so nobody can name a different customer.
 */
const signature = (provider: SocialProvider, state: string, customerId: number) =>
  createHmac("sha256", config.social(provider)!.secret).update(`${state}.${customerId}`).digest("base64url");

const sameText = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function providerOf(request: Request): SocialProvider {
  const { provider } = request.params;
  if (!isOneOf(socialProviders, provider) || !config.social(provider)) {
    throw new HttpError(404, "That way to sign in is not available.");
  }
  return provider;
}

const redirectUriOf = (request: Request, provider: SocialProvider) =>
  `${request.protocol}://${request.get("host")}/api/shop/auth/${provider}/callback`;

/** The account for this person, created on their first visit. Null when their email belongs to another account. */
async function accountFor(provider: SocialProvider, profile: SocialProfile) {
  const key = provider === "google" ? { googleId: profile.id } : { facebookId: profile.id };
  const known = await prisma.shopCustomer.findUnique({ where: key });
  if (known) return known;
  const email = profile.email.trim().toLowerCase() || null;
  // Never joined by email: password accounts have not proved that they own theirs.
  if (email && (await prisma.shopCustomer.findUnique({ where: { email } }))) return null;
  const name = profile.name.trim().slice(0, 120) || "Customer";
  // No password: an empty hash never matches one.
  return prisma.shopCustomer.create({ data: { ...key, name, email, passwordHash: "" } });
}

/** Adds this Google or Facebook login to a customer who already has an account. */
async function connectAccount(provider: SocialProvider, profile: SocialProfile, customerId: number) {
  const key = provider === "google" ? { googleId: profile.id } : { facebookId: profile.id };
  const owner = await prisma.shopCustomer.findUnique({ where: key });
  if (owner && owner.id !== customerId) return "already-linked";
  await prisma.shopCustomer.update({ where: { id: customerId }, data: key });
  return "connected";
}

shopSocialRouter.get(
  "/:provider",
  route(async (request, response) => {
    const provider = providerOf(request);
    const state = randomBytes(24).toString("base64url");
    // "?connect=1" from a signed-in customer adds this login to their account instead of making a new one.
    const customer = request.query.connect ? await findShopCustomer(request) : null;
    writeState(response, customer ? `${state}.${customer.id}.${signature(provider, state, customer.id)}` : state, 600);
    response.redirect(authorizeUrl(provider, redirectUriOf(request, provider), state));
  }),
);

shopSocialRouter.get(
  "/:provider/callback",
  route(async (request, response) => {
    const provider = providerOf(request);
    enforceRateLimit(response, `shop-social:${request.ip}`, "Too many attempts. Try again later.");
    const back = (problem?: string) => response.redirect(`/shop${problem ? `?signin=${problem}` : ""}#account`);
    const { code, state } = request.query;
    const cookie = new RegExp(`(?:^|;\\s*)${stateCookie}=([A-Za-z0-9_.-]+)`).exec(request.headers.cookie || "")?.[1];
    const [expected, startedBy, proof] = (cookie ?? "").split(".");
    // The state proves this browser started the sign-in.
    if (!expected || state !== expected) return back("failed");
    const connecting = startedBy ? Number(startedBy) : 0;
    if (startedBy && !sameText(proof ?? "", signature(provider, expected, connecting))) return back("failed");
    if (typeof code !== "string" || !code) return back("cancelled");

    try {
      const profile = await fetchProfile(provider, code, redirectUriOf(request, provider));
      if (connecting) {
        const result = await connectAccount(provider, profile, connecting);
        writeState(response, "", 0);
        return back(result);
      }
      const customer = await accountFor(provider, profile);
      if (!customer) return back("email-used");
      await startShopSession(customer.id, response);
    } catch (error) {
      console.error(`${provider} sign-in failed:`, error instanceof Error ? error.message : error);
      return back("failed");
    }
    writeState(response, "", 0);
    back();
  }),
);
