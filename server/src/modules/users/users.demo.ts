import { config } from "../../config.js";
import { HttpError } from "../../lib/httpError.js";

export const isDemoAccount = (email: string) => config.demoAccountEmails.includes(email);

/** Refuses changes to a shared demo account, which would lock out the next visitor. */
export function assertNotDemoAccount(email: string | undefined) {
  if (email && isDemoAccount(email)) {
    throw new HttpError(403, "This is a shared demo account, so it cannot be changed or removed.");
  }
}
