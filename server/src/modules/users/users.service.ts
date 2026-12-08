import { accessModules, type Permissions } from "../../constants/access.js";
import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";

/** Prisma nested-create rows for a user's module permissions. */
export function permissionRows(permissions: Permissions) {
  return accessModules.map((module) => ({ module, canView: permissions[module] }));
}

/** Refuses a change that would leave the workspace without a usable administrator. */
export async function assertAnotherActiveAdmin(excludedUserId: number, message: string) {
  const otherAdmins = await prisma.userAccount.count({
    where: { id: { not: excludedUserId }, role: "ADMIN", status: "ACTIVE", passwordHash: { not: null } },
  });
  if (otherAdmins === 0) throw new HttpError(409, message);
}

export async function findEmail(userId: number): Promise<string | undefined> {
  const user = await prisma.userAccount.findUnique({ where: { id: userId }, select: { email: true } });
  return user?.email;
}

export async function isActiveAdmin(userId: number): Promise<boolean> {
  const user = await prisma.userAccount.findUnique({ where: { id: userId }, select: { role: true, status: true } });
  return user?.role === "ADMIN" && user.status === "ACTIVE";
}
