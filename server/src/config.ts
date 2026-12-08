/** Central runtime configuration. Read environment variables here, not in modules. */
export const config = {
  port: Number(process.env.PORT || process.env.API_PORT || 3001),
  isProduction: process.env.NODE_ENV === "production",
  isServerless: Boolean(process.env.VERCEL),
  jsonBodyLimit: "32kb",
  session: {
    cookieName: "inventra_session",
    lifetimeMs: 7 * 24 * 60 * 60 * 1000,
  },
  /** Read lazily so the value can be changed without re-importing the module. */
  get authSetupSecret(): string {
    return process.env.AUTH_SETUP_SECRET || "";
  },
  minSetupSecretLength: 32,
  /**
   * Shared accounts behind the sign-in screen's demo buttons (src/config/demoLogins.js).
   * Visitors must not be able to break them. The same switch that hides the buttons unlocks them.
   */
  get demoAccountEmails(): string[] {
    if (process.env.VITE_SHOW_DEMO_LOGINS === "false") return [];
    return ["dara.vann@demo.example", "admin@inventra.local"];
  },
  /** On the public site, demo logins let any visitor swap the payment code, so the shop warns not to pay. */
  get shopPaymentsAreDemo(): boolean {
    return this.isServerless && this.demoAccountEmails.length > 0;
  },
};
