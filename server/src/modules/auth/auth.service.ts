import { createHash, timingSafeEqual } from "node:crypto";
import { roleDefaults } from "../../constants/access.js";
import { hashPassword } from "../../lib/password.js";
import { prisma } from "../../lib/prisma.js";
import { permissionRows } from "../users/users.service.js";
import type { FirstAdminInput } from "./auth.schema.js";

export function setupSecretMatches(candidate: unknown, expected: string): boolean {
  if (typeof candidate !== "string") return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(candidate), digest(expected)) && candidate.length === expected.length;
}

/** Creates (or promotes) the first administrator. Returns null if setup already happened. */
export async function createFirstAdmin({ fullName, email, password }: FirstAdminInput) {
  const passwordHash = await hashPassword(password);
  const admin = { fullName, passwordHash, role: "ADMIN", status: "ACTIVE" };
  const permissions = permissionRows(roleDefaults.ADMIN);

  return prisma.$transaction(async (transaction) => {
    await transaction.appSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
    // Claiming the flag inside the transaction guarantees setup can only succeed once.
    const claim = await transaction.appSettings.updateMany({
      where: { id: 1, authSetupComplete: false },
      data: { authSetupComplete: true },
    });
    if (claim.count !== 1) return null;

    const existing = await transaction.userAccount.findUnique({ where: { email } });
    if (existing) {
      return transaction.userAccount.update({
        where: { id: existing.id },
        data: { ...admin, permissions: { deleteMany: {}, create: permissions } },
        include: { permissions: true },
      });
    }
    return transaction.userAccount.create({
      data: { ...admin, email, permissions: { create: permissions } },
      include: { permissions: true },
    });
  });
}
