import { createHash, timingSafeEqual } from "node:crypto";

import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SHA-256 of a one-time token. Temporary: removed once the sign-in issue is fixed. */
const TOKEN_SHA256 = "79a210e7b9a4e9ddd1b63568e16a0f20c11b091192c31ceb7dc97d42a5d868a1";

function tokenOk(token: string | null): boolean {
  if (!token) return false;
  const got = createHash("sha256").update(token).digest();
  const want = Buffer.from(TOKEN_SHA256, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function GET(req: Request) {
  if (!tokenOk(req.headers.get("x-maintenance-token"))) return new Response("Not found", { status: 404 });
  const row = await prisma.collection.findUnique({ where: { handle: "__auth-log" } });
  const googleUsers = await prisma.account.count({ where: { provider: "google" } });
  return Response.json({ googleAccounts: googleUsers, errors: row?.description ? JSON.parse(row.description) : [] });
}
