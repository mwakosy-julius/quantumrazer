import { createHash, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SHA-256 of a one-time token. Temporary diagnostic: removed after use. */
const TOKEN_SHA256 = "95be801b4bf59dabe3738127e910a455ec5807eb696206b6e27ad3296229591c";

function tokenOk(token: string | null): boolean {
  if (!token) return false;
  const got = createHash("sha256").update(token).digest();
  const want = Buffer.from(TOKEN_SHA256, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Describes the sign-in settings without revealing any secret values. */
function shape(name: string) {
  const v = process.env[name];
  if (v == null) return { set: false };
  return {
    set: true,
    empty: v.trim() === "",
    length: v.length,
    spacesOrQuotes: v !== v.trim() || /^["']|["']$/.test(v.trim()),
  };
}

export async function GET(req: Request) {
  if (!tokenOk(req.headers.get("x-maintenance-token"))) return new Response("Not found", { status: 404 });
  const id = process.env.GOOGLE_CLIENT_ID ?? process.env.AUTH_GOOGLE_ID ?? "";
  const url = (name: string) => {
    const v = process.env[name];
    if (v == null) return null;
    try {
      const u = new URL(v.trim());
      return { host: u.host, protocol: u.protocol, path: u.pathname };
    } catch {
      return "invalid";
    }
  };
  let authError: string | null = null;
  try {
    const { auth } = await import("@/lib/auth");
    await auth();
  } catch (e) {
    authError = e instanceof Error ? `${e.name}: ${e.message}`.slice(0, 300) : String(e);
  }
  return Response.json({
    AUTH_SECRET: shape("AUTH_SECRET"),
    NEXTAUTH_SECRET: shape("NEXTAUTH_SECRET"),
    AUTH_URL: url("AUTH_URL"),
    NEXTAUTH_URL: url("NEXTAUTH_URL"),
    GOOGLE_CLIENT_ID: { ...shape("GOOGLE_CLIENT_ID"), looksRight: id.trim().endsWith(".apps.googleusercontent.com") },
    GOOGLE_CLIENT_SECRET: shape("GOOGLE_CLIENT_SECRET"),
    AUTH_GOOGLE_ID: shape("AUTH_GOOGLE_ID"),
    AUTH_GOOGLE_SECRET: shape("AUTH_GOOGLE_SECRET"),
    AUTH_TRUST_HOST: process.env.AUTH_TRUST_HOST ?? null,
    authError,
  });
}
