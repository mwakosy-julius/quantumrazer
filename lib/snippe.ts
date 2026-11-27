import { Snippe } from "@snippe/sdk";

/** Snippe payment profile (checkout look and allowed methods), from the Snippe dashboard. */
export const SNIPPE_PROFILE_ID = process.env.SNIPPE_PROFILE_ID?.trim() || "4789ce94-be0a-4b7d-8046-7d6ab4ffe113";

/** Orders paid through Snippe store the checkout session reference with this prefix. */
export const SNIPPE_REF_PREFIX = "snippe:";

/** First non-empty value among several environment variable names. */
function env(...names: string[]): string | undefined {
  for (const n of names) {
    const v = process.env[n]?.trim();
    if (v) return v;
  }
  return undefined;
}

/** API key: `SNIPPE_API_KEY`, or the shop's `SNP_SECRET_KEY` / `SNP_API_KEY`. */
export const snippeApiKey = () => env("SNIPPE_API_KEY", "SNP_SECRET_KEY", "SNP_API_KEY");

/** Webhook signing secret: `SNIPPE_WEBHOOK_SECRET` or `SNP_WEBHOOK_SECRET`. */
export const snippeWebhookSecret = () => env("SNIPPE_WEBHOOK_SECRET", "SNP_WEBHOOK_SECRET");

/**
 * Base URL: `SNIPPE_BASE_URL` or `SNP_BASE_URL`. Only the origin is used, because the
 * SDK adds `/api/v1/...` itself ("https://api.snippe.sh/v1" becomes "https://api.snippe.sh").
 */
export function snippeBaseUrl(): string | undefined {
  const raw = env("SNIPPE_BASE_URL", "SNP_BASE_URL");
  if (!raw) return undefined;
  try {
    return new URL(raw.includes("://") ? raw : `https://${raw}`).origin;
  } catch {
    return undefined;
  }
}

let cached: Snippe | null | undefined;

/** Lazily create the client so a missing key never breaks the build. Returns null when not configured. */
export function getSnippe(): Snippe | null {
  if (cached !== undefined) return cached;
  const apiKey = snippeApiKey();
  cached = apiKey ? new Snippe({ apiKey, baseUrl: snippeBaseUrl() }) : null;
  return cached;
}

export function snippeRefFromOrder(stored: string | null | undefined): string | null {
  return stored?.startsWith(SNIPPE_REF_PREFIX) ? stored.slice(SNIPPE_REF_PREFIX.length) : null;
}

/** Tanzanian numbers in the +255 format Snippe expects ("0687…" → "+255687…"). */
export function toTzPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("255")) return `+${digits}`;
  if (digits.startsWith("0")) return `+255${digits.slice(1)}`;
  return `+255${digits}`;
}
