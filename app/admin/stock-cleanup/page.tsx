import { StockCleanupForm, type KeepVariant } from "@/components/admin/StockCleanupForm";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/** The products actually in the shop, with their selling price (TSh) and a starting stock guess. */
const IN_STOCK: { slug: string; price: number; stock: number[] }[] = [
  { slug: "x2-wireless-mouse", price: 25_000, stock: [4] },
  { slug: "laptop-stand-aluminium", price: 25_000, stock: [1] },
  { slug: "wesley-backpack-premium", price: 60_000, stock: [1] },
  { slug: "gear-backpack-tech", price: 35_000, stock: [1] },
];

export default async function StockCleanupPage() {
  const products = await prisma.product.findMany({
    include: { variants: { orderBy: { sku: "asc" } } },
    orderBy: { name: "asc" },
  });

  const keepSlugs = new Set(IN_STOCK.map((p) => p.slug));
  const keep: KeepVariant[] = [];
  for (const plan of IN_STOCK) {
    const p = products.find((x) => x.slug === plan.slug);
    p?.variants.forEach((v, i) =>
      keep.push({
        variantId: v.id,
        productName: p.name,
        option: [v.colorName, v.size].filter((s) => s && s !== "One Size" && s !== "OS").join(" · ") || "Standard",
        price: plan.price,
        stock: plan.stock[i] ?? 0,
        currentStock: v.inventoryCount,
      }),
    );
  }
  const missing = IN_STOCK.filter((p) => !products.some((x) => x.slug === p.slug)).map((p) => p.slug);
  const toHide = products.filter((p) => !keepSlugs.has(p.slug)).map((p) => ({ name: p.name, isActive: p.isActive }));

  return (
    <div className="max-w-3xl">
      <h1 className="text-[24px] font-semibold text-[#111111]">Stock clean-up</h1>
      <p className="mt-2 text-[14px] text-[#6B7280]">
        Keep only the products you have in the shop. Check the stock for each colour, then apply. Everything else is
        hidden from the website with stock set to 0. Nothing is deleted: you can switch any product back on from
        Products later.
      </p>
      {missing.length > 0 && (
        <p className="mt-4 rounded-md bg-[#FEF3C7] p-3 text-[14px] text-[#92400E]">Not found: {missing.join(", ")}</p>
      )}
      <StockCleanupForm keep={keep} toHide={toHide} />
    </div>
  );
}
