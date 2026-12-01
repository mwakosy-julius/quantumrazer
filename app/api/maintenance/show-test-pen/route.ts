import { createHash, timingSafeEqual } from "node:crypto";

import { revalidatePath, revalidateTag } from "next/cache";

import { TEST_PEN } from "@/lib/catalog/sync";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** SHA-256 of a one-time token. Temporary: this route is removed after it has run once. */
const TOKEN_SHA256 = "ac4027981ab583426bb1acf83d6a88d8fc358ef5c55d7c610cf3263ec8fd4299";

function tokenOk(token: string | null): boolean {
  if (!token) return false;
  const got = createHash("sha256").update(token).digest();
  const want = Buffer.from(TOKEN_SHA256, "hex");
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Put the TSh 1,000 test pen back in the shop. */
export async function POST(req: Request) {
  if (!tokenOk(req.headers.get("x-maintenance-token"))) return new Response("Not found", { status: 404 });
  const res = await prisma.product.updateMany({
    where: { slug: TEST_PEN.slug },
    data: { isActive: true },
  });
  const variants = await prisma.productVariant.findMany({
    where: { product: { slug: TEST_PEN.slug } },
    select: { inventoryCount: true, price: true },
  });
  revalidateTag("products");
  revalidatePath("/", "layout");
  return Response.json({
    ok: true,
    shown: res.count,
    stock: variants.map((v) => v.inventoryCount),
    price: variants.map((v) => Number(v.price)),
  });
}
