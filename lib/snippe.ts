import { Snippe } from "@snippe/sdk";

/** Snippe payment profile (checkout look and allowed methods), from the Snippe dashboard. */
export const SNIPPE_PROFILE_ID = process.env.SNIPPE_PROFILE_ID?.trim() || "4789ce94-be0a-4b7d-8046-7d6ab4ffe113";

/** Orders paid through Snippe store the checkout session reference with this prefix. */
export const SNIPPE_REF_PREFIX = "snippe:";

let cached: Snippe | null | undefined;

/** Lazily create the client so a missing key never breaks the build. Returns null when not configured. */
export function getSnippe(): Snippe | null {
  if (cached !== undefined) return cached;
  const apiKey = process.env.SNIPPE_API_KEY?.trim();
  const baseUrl = process.env.SNIPPE_BASE_URL?.trim() || undefined;
  cached = apiKey ? new Snippe({ apiKey, baseUrl }) : null;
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
