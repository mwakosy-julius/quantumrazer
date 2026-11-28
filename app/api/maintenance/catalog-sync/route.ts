import { createHash, timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";

import { syncCatalog } from "@/lib/catalog/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SHA-256 of a one-time token. Temporary: this route is removed after it has run once. */
const TOKEN_SHA256 = "44d8ddf82a658be0026a653ed52bc249f24b295e9fb7a79d7bfae0fbf0adb368";

function tokenOk(token: string | null): boolean {
  if (!token) return false;
  const got = createHash("sha256").update(token).digest();
  const want = Buffer.from(TOKEN_SHA256, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function POST(req: Request) {
  if (!tokenOk(req.headers.get("x-maintenance-token"))) return new Response("Not found", { status: 404 });
  const result = await syncCatalog();
  revalidateTag("products");
  revalidatePath("/", "layout");
  return Response.json({ ok: true, ...result });
}
