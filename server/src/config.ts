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
   * The AI that answers customer questions the keyword answers cannot, or null when no key is set.
   * AI_PROVIDER: "gemini" (default) or "openai" (also works for other OpenAI-compatible companies, with AI_BASE_URL).
   * AI_DAILY_LIMIT caps how many questions the AI answers per day, so the cost cannot run away.
   */
  get ai() {
    const key = process.env.AI_API_KEY?.trim();
    if (!key) return null;
    const provider =
      process.env.AI_PROVIDER?.trim().toLowerCase() === "openai" ? ("openai" as const) : ("gemini" as const);
    const limit = Math.floor(Number(process.env.AI_DAILY_LIMIT));
    return {
      provider,
      key,
      model: process.env.AI_MODEL?.trim() || (provider === "gemini" ? "gemini-3.5-flash-lite" : "gpt-4o-mini"),
      baseUrl: (process.env.AI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, ""),
      dailyLimit: limit > 0 ? limit : 200,
    };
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
