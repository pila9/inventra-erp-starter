import { prisma } from "../../lib/prisma.js";

export const findKhqr = () => prisma.paymentQr.findUnique({ where: { id: 1 } });
