import { createHash, timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";

import { TEST_PEN } from "@/lib/catalog/sync";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SHA-256 of a one-time token. Temporary: this route is removed after it has run once. */
const TOKEN_SHA256 = "64c73c0224179d2043fafa0dd7d60fa73544595b205b3e3ee94e1c054c8d4cd3";

function tokenOk(token: string | null): boolean {
  if (!token) return false;
  const got = createHash("sha256").update(token).digest();
  const want = Buffer.from(TOKEN_SHA256, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Hide the TSh 1,000 test pen from the shop (stock is kept, nothing is deleted). */
export async function POST(req: Request) {
  if (!tokenOk(req.headers.get("x-maintenance-token"))) return new Response("Not found", { status: 404 });
  const res = await prisma.product.updateMany({
    where: { slug: TEST_PEN.slug },
    data: { isActive: false },
  });
  revalidateTag("products");
  revalidatePath("/", "layout");
  return Response.json({ ok: true, hidden: res.count });
}
