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
  /** Keys for "Continue with Google / Facebook", or null when that way to sign in is not set up. */
  social(provider: "google" | "facebook") {
    const [id, secret] =
      provider === "google"
        ? [process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET]
        : [process.env.FACEBOOK_APP_ID, process.env.FACEBOOK_APP_SECRET];
    return id?.trim() && secret?.trim() ? { id: id.trim(), secret: secret.trim() } : null;
  },
  /** ABA PayWay keys, or null when not set up. The sandbox takes no real money. */
  get payway() {
    const merchantId = process.env.PAYWAY_MERCHANT_ID?.trim();
    const apiKey = process.env.PAYWAY_API_KEY?.trim();
    if (!merchantId || !apiKey) return null;
    // ABA's email gives full API addresses, so only the start (https://host) of a pasted one is kept.
    const address = process.env.PAYWAY_BASE_URL?.trim() || "https://checkout-sandbox.payway.com.kh";
    const baseUrl = URL.canParse(address) ? new URL(address).origin : "https://checkout-sandbox.payway.com.kh";
    return { merchantId, apiKey, baseUrl, sandbox: baseUrl.includes("sandbox") };
  },
  /** The admin's address for links in alerts. Set by Vercel; ADMIN_URL gives a developer's computer one too. */
  get adminUrl(): string {
    if (process.env.ADMIN_URL?.trim()) return process.env.ADMIN_URL.trim();
    const host = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    return host ? `https://${host}/admin` : "";
  },
  get telegramBotToken(): string {
    return process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  },
  /** Where payment alerts go, or null when not set up. */
  get telegram() {
    const botToken = this.telegramBotToken;
    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
    return botToken && chatId ? { botToken, chatId } : null;
  },
  /**
   * The customer-facing Telegram helper bot, or null when not set up. It is a separate bot from the alert bot
   * (made with @BotFather), so customers chat with it and the owner's alerts stay private.
   * The secret Telegram sends back with every message is worked out from the token, so no second setting is needed.
   */
  get helperBot() {
    const token = process.env.TELEGRAM_HELPER_BOT_TOKEN?.trim();
    return token ? { token } : null;
  },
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
