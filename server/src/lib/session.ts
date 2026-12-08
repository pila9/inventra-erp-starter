import { createHash, randomBytes } from "node:crypto";
import type { Request, Response } from "express";
import { config } from "../config.js";
import { prisma } from "./prisma.js";

const { cookieName, lifetimeMs } = config.session;

export function tokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function sessionTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.cookie || "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${cookieName}=([A-Za-z0-9_-]+)`));
  return match?.[1] || null;
}

function writeSessionCookie(response: Response, token: string, maxAgeSeconds: number) {
  const secure = config.isProduction ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}${secure}`,
  );
}

export function clearSessionCookie(response: Response) {
  writeSessionCookie(response, "", 0);
}

export async function createSession(userId: number, response: Response) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + lifetimeMs);
  await prisma.authSession.create({ data: { tokenHash: tokenHash(token), userId, expiresAt } });
  writeSessionCookie(response, token, Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000)));
}
