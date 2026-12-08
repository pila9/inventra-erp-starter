import { randomBytes } from "node:crypto";
import { Router } from "express";
import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { enforceRateLimit, resetRateLimit } from "../../lib/rateLimit.js";
import { route, valid } from "../../lib/route.js";
import { clearSessionCookie, createSession, sessionTokenFromRequest, tokenHash } from "../../lib/session.js";
import { isRecord, isValidPassword, passwordLength } from "../../lib/validation.js";
import { currentUser, requireAuthentication } from "../../middleware/auth.js";
import { assertNotDemoAccount } from "../users/users.demo.js";
import { presentUser } from "../users/users.presenter.js";
import { parseFirstAdmin } from "./auth.schema.js";
import { createFirstAdmin, setupSecretMatches } from "./auth.service.js";

export const authRouter = Router();

// Verified when the email is unknown, so response time does not reveal which accounts exist.
const dummyPasswordHash = hashPassword(randomBytes(32).toString("hex"));

authRouter.get(
  "/status",
  route(async (_request, response) => {
    const settings = await prisma.appSettings.findUnique({ where: { id: 1 }, select: { authSetupComplete: true } });
    response.json({
      setupRequired: !settings?.authSetupComplete,
      setupAvailable: config.authSetupSecret.length >= config.minSetupSecretLength,
    });
  }),
);

authRouter.post(
  "/setup",
  route(async (request, response) => {
    const key = `setup:${request.ip || "unknown"}`;
    enforceRateLimit(response, key, "Too many setup attempts. Try again later.");

    const body = isRecord(request.body) ? request.body : {};
    if (config.authSetupSecret.length < config.minSetupSecretLength) {
      throw new HttpError(503, "Initial setup is disabled. Configure AUTH_SETUP_SECRET with at least 32 characters.");
    }
    if (!setupSecretMatches(body.setupSecret, config.authSetupSecret)) {
      throw new HttpError(401, "Setup secret is incorrect.");
    }
    const user = await createFirstAdmin(valid(parseFirstAdmin(body)));
    if (!user) throw new HttpError(409, "Initial setup has already been completed.");

    resetRateLimit(key);
    await createSession(user.id, response);
    response.status(201).json(presentUser(user));
  }),
);

authRouter.post(
  "/login",
  route(async (request, response) => {
    const key = `login:${request.ip || "unknown"}`;
    enforceRateLimit(response, key, "Too many sign-in attempts. Try again later.");

    const { email, password } = isRecord(request.body) ? request.body : {};
    if (typeof email !== "string" || typeof password !== "string" || password.length > passwordLength.max) {
      throw new HttpError(400, "Enter your email address and password.");
    }
    const user = await prisma.userAccount.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { permissions: true },
    });
    const passwordValid = await verifyPassword(password, user?.passwordHash || (await dummyPasswordHash));
    if (!user || !passwordValid || user.status !== "ACTIVE") {
      throw new HttpError(401, "Email or password is incorrect.");
    }
    resetRateLimit(key);
    await createSession(user.id, response);
    response.json(presentUser(user));
  }),
);

authRouter.get("/me", requireAuthentication, (_request, response) => {
  response.json(currentUser(response));
});

authRouter.post(
  "/logout",
  requireAuthentication,
  route(async (request, response) => {
    const token = sessionTokenFromRequest(request);
    if (!token) throw new HttpError(401, "Sign in to continue.");
    await prisma.authSession.deleteMany({ where: { tokenHash: tokenHash(token) } });
    clearSessionCookie(response);
    response.status(204).end();
  }),
);

authRouter.post(
  "/password",
  requireAuthentication,
  route(async (request, response) => {
    const { id, email } = currentUser(response);
    assertNotDemoAccount(email);
    const key = `password:${id}`;
    enforceRateLimit(response, key, "Too many password attempts. Try again later.");

    const { currentPassword, newPassword } = isRecord(request.body) ? request.body : {};
    if (typeof currentPassword !== "string" || currentPassword.length > passwordLength.max) {
      throw new HttpError(400, "Enter your current password.");
    }
    if (!isValidPassword(newPassword)) throw new HttpError(400, "Password must be between 12 and 128 characters.");
    if (newPassword === currentPassword) throw new HttpError(400, "Choose a password you are not already using.");

    const user = await prisma.userAccount.findUniqueOrThrow({ where: { id }, select: { passwordHash: true } });
    // 400, not 401: the session is still good, only the typed password is wrong.
    if (!(await verifyPassword(currentPassword, user.passwordHash || (await dummyPasswordHash)))) {
      throw new HttpError(400, "Current password is incorrect.");
    }
    const token = sessionTokenFromRequest(request)!;
    await prisma.$transaction([
      prisma.userAccount.update({ where: { id }, data: { passwordHash: await hashPassword(newPassword) } }),
      // Sign out every other device.
      prisma.authSession.deleteMany({ where: { userId: id, tokenHash: { not: tokenHash(token) } } }),
    ]);
    resetRateLimit(key);
    response.status(204).end();
  }),
);
