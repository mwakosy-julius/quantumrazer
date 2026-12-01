import { createHash, timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";

import { applyPhotoPlan, ensureLaptopSleeve } from "@/lib/catalog/photos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SHA-256 of a one-time token. Temporary: this route is removed after it has run once. */
const TOKEN_SHA256 = "be0f077dfbfb205521ebd24bb5eab21d4aa5cbb13eba44f6d53f9fdf1504b4d1";

function tokenOk(token: string | null): boolean {
  if (!token) return false;
  const got = createHash("sha256").update(token).digest();
  const want = Buffer.from(TOKEN_SHA256, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Add the laptop sleeve and put the new photos on the live products. */
export async function POST(req: Request) {
  if (!tokenOk(req.headers.get("x-maintenance-token"))) return new Response("Not found", { status: 404 });
  const sleeve = await ensureLaptopSleeve();
  const photos = await applyPhotoPlan();
  revalidateTag("products");
  revalidatePath("/", "layout");
  return Response.json({ ok: true, sleeve, photos });
}
