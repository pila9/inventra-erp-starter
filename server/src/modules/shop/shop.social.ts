import { config } from "../../config.js";
import { isRecord } from "../../lib/validation.js";

export const socialProviders = ["google", "facebook"] as const;
export type SocialProvider = (typeof socialProviders)[number];

/** Who the provider says is signing in. `email` is "" when it gives none we can trust. */
export type SocialProfile = { id: string; name: string; email: string };

const settings = {
  google: { authorize: "https://accounts.google.com/o/oauth2/v2/auth", scope: "openid email profile" },
  facebook: { authorize: "https://www.facebook.com/dialog/oauth", scope: "public_profile,email" },
};

/** The provider's "Continue as…" page. */
export function authorizeUrl(provider: SocialProvider, redirectUri: string, state: string) {
  const url = new URL(settings[provider].authorize);
  url.search = new URLSearchParams({
    client_id: config.social(provider)!.id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: settings[provider].scope,
    state,
  }).toString();
  return url.toString();
}

async function readJson(response: Response) {
  const body: unknown = await response.json();
  if (!response.ok || !isRecord(body)) throw new Error(`Sign-in provider answered ${response.status}.`);
  return body;
}

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** Swaps the one-time code for the person's details, talking to the provider directly. */
export async function fetchProfile(
  provider: SocialProvider,
  code: string,
  redirectUri: string,
): Promise<SocialProfile> {
  const { id: clientId, secret } = config.social(provider)!;
  const form = new URLSearchParams({ client_id: clientId, client_secret: secret, code, redirect_uri: redirectUri });

  if (provider === "google") {
    form.set("grant_type", "authorization_code");
    const token = await readJson(await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: form }));
    // Received straight from Google over HTTPS, so its signature need not be checked again.
    const claims: unknown = JSON.parse(Buffer.from(text(token.id_token).split(".")[1] ?? "", "base64url").toString());
    if (!isRecord(claims) || claims.aud !== clientId || !text(claims.sub)) throw new Error("Unexpected Google reply.");
    const verified = claims.email_verified === true;
    return { id: text(claims.sub), name: text(claims.name), email: verified ? text(claims.email) : "" };
  }

  const token = await readJson(
    await fetch("https://graph.facebook.com/oauth/access_token", { method: "POST", body: form }),
  );
  const me = await readJson(
    await fetch("https://graph.facebook.com/me?fields=id,name,email", {
      headers: { authorization: `Bearer ${text(token.access_token)}` },
    }),
  );
  if (!text(me.id)) throw new Error("Unexpected Facebook reply.");
  return { id: text(me.id), name: text(me.name), email: text(me.email) };
}
