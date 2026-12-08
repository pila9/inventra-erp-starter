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
};
