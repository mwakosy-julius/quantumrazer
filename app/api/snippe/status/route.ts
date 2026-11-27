import { SnippeError } from "@snippe/sdk";

import { auth } from "@/lib/auth";
import { getSnippe, SNIPPE_PROFILE_ID, snippeApiKey, snippeBaseUrl, snippeWebhookSecret } from "@/lib/snippe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Admin-only connection check. Makes one read-only call to Snippe (list 1 checkout
 * session) and reports which settings are present. Never returns secret values.
 */
export async function GET() {
  const session = await auth();
  if (!session?.user?.isAdmin) return Response.json({ error: "Admins only" }, { status: 403 });

  const key = snippeApiKey();
  const report: Record<string, unknown> = {
    apiKeySet: Boolean(key),
    apiKeyLooksRight: key ? key.startsWith("snp_") : false,
    webhookSecretSet: Boolean(snippeWebhookSecret()),
    baseUrl: snippeBaseUrl() ?? "https://api.snippe.sh (default)",
    profileId: SNIPPE_PROFILE_ID,
  };

  const snippe = getSnippe();
  if (!snippe) return Response.json({ ...report, connected: false, problem: "No API key found" });
  try {
    await snippe.checkout.list({ limit: 1 });
    return Response.json({ ...report, connected: true });
  } catch (err) {
    const e = err as SnippeError;
    return Response.json({ ...report, connected: false, problem: e.message, status: e.status, errorCode: e.errorCode });
  }
}
