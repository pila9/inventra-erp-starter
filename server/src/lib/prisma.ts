import { PrismaClient } from "@prisma/client";

/** Shared Prisma client. Never create another one inside a module. */
export const prisma = new PrismaClient();
