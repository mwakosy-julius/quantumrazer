import { createHash, timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";

import { applyPhotoPlan } from "@/lib/catalog/photos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SHA-256 of a one-time token. Temporary: this route is removed after it has run once. */
const TOKEN_SHA256 = "b61c86577ca647566ab2548dc55d778877be6389ec78440c8d5d29465a179353";

function tokenOk(token: string | null): boolean {
  if (!token) return false;
  const got = createHash("sha256").update(token).digest();
  const want = Buffer.from(TOKEN_SHA256, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Put the shop's own photos on the stand, mouse and backpacks. */
export async function POST(req: Request) {
  if (!tokenOk(req.headers.get("x-maintenance-token"))) return new Response("Not found", { status: 404 });
  const photos = await applyPhotoPlan();
  revalidateTag("products");
  revalidatePath("/", "layout");
  return Response.json({ ok: true, photos });
}
