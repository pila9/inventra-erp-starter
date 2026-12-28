import { HttpError } from "../../lib/httpError.js";
import { prisma } from "../../lib/prisma.js";

const defaultMessage = "We are doing some updates. Please come back soon.";

/** What customers are told while the shop is closed for maintenance, or null when it is open. */
export async function maintenanceMessage() {
  const settings = await prisma.appSettings.findUnique({
    where: { id: 1 },
    select: { maintenanceMode: true, maintenanceMessage: true },
  });
  return settings?.maintenanceMode ? settings.maintenanceMessage || defaultMessage : null;
}

/** Stops new orders while the shop is closed. The website hides itself; this also covers the phone app. */
export async function requireShopOpen() {
  const message = await maintenanceMessage();
  if (message) throw new HttpError(503, message);
}
