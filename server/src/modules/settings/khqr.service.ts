import { config } from "../../config.js";
import { prisma } from "../../lib/prisma.js";

export const findKhqr = () => prisma.paymentQr.findUnique({ where: { id: 1 } });

/** The QR customers may pay to, or null when none is uploaded or taking payments is not safe. */
export async function shopKhqr() {
  return config.shopPaymentsLocked ? null : findKhqr();
}
