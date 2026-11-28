import { Gender, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

/** What the shop actually has. Stock goes on the first colour (by SKU) unless listed per colour. */
export const IN_STOCK_PLAN: { slug: string; price: number; stock: number[] }[] =
  [
    { slug: "x2-wireless-mouse", price: 25_000, stock: [4] },
    { slug: "laptop-stand-aluminium", price: 25_000, stock: [4] },
    { slug: "wesley-backpack-premium", price: 60_000, stock: [5] },
    { slug: "gear-backpack-tech", price: 35_000, stock: [3] },
    { slug: "test-pen", price: 1_000, stock: [20] },
  ];

export const TEST_PEN = {
  slug: "test-pen",
  name: "Test Pen",
  sku: "QR-TEST-PEN",
  price: 1_000,
  stock: 20,
  image: "https://images.unsplash.com/photo-1585336261022-680e295ce3fe",
};

/** Create the TSh 1,000 test pen (in Accessories) if it doesn't exist yet. */
export async function ensureTestPen(): Promise<"created" | "exists"> {
  const existing = await prisma.product.findUnique({
    where: { slug: TEST_PEN.slug },
  });
  if (existing) return "exists";
  const [category, reference] = await Promise.all([
    prisma.category.findUnique({ where: { slug: "accessories" } }),
    prisma.product.findUnique({
      where: { slug: "x2-wireless-mouse" },
      select: { currency: true },
    }),
  ]);
  await prisma.product.create({
    data: {
      name: TEST_PEN.name,
      slug: TEST_PEN.slug,
      description:
        "A simple blue ballpoint pen. Listed at TSh 1,000 so the shop can test payments end to end.",
      categoryId: category?.id,
      brand: "Quantum Razer",
      currency: reference?.currency ?? "TSH",
      gender: Gender.UNISEX,
      isNew: true,
      isActive: true,
      variants: {
        create: {
          sku: TEST_PEN.sku,
          colorName: "Blue",
          size: "One Size",
          price: new Prisma.Decimal(TEST_PEN.price),
          inventoryCount: TEST_PEN.stock,
        },
      },
      images: {
        create: {
          url: TEST_PEN.image,
          altText: "Blue ballpoint pen",
          isPrimary: true,
          displayOrder: 0,
        },
      },
    },
  });
  return "created";
}

/**
 * One-off catalogue tidy-up: add the test pen, keep only the products in
 * IN_STOCK_PLAN (with their price and stock), hide every other product with
 * stock 0, and delete the demo reviews that came with the starter data.
 */
export async function syncCatalog() {
  const pen = await ensureTestPen();
  const products = await prisma.product.findMany({
    where: { slug: { in: IN_STOCK_PLAN.map((p) => p.slug) } },
    include: { variants: { orderBy: { sku: "asc" } } },
  });
  const keepIds = products.map((p) => p.id);
  const kept: string[] = [];

  const hidden = await prisma.$transaction(async (tx) => {
    for (const plan of IN_STOCK_PLAN) {
      const p = products.find((x) => x.slug === plan.slug);
      if (!p) continue;
      for (let i = 0; i < p.variants.length; i++) {
        const v = p.variants[i];
        const stock = plan.stock[i] ?? 0;
        await tx.productVariant.update({
          where: { id: v.id },
          data: {
            price: new Prisma.Decimal(plan.price),
            compareAtPrice: null,
            inventoryCount: stock,
          },
        });
        kept.push(`${p.name} (${v.colorName}): ${stock}`);
      }
    }
    await tx.product.updateMany({
      where: { id: { in: keepIds } },
      data: { isActive: true },
    });
    const res = await tx.product.updateMany({
      where: { id: { notIn: keepIds }, isActive: true },
      data: { isActive: false },
    });
    await tx.productVariant.updateMany({
      where: { productId: { notIn: keepIds } },
      data: { inventoryCount: 0 },
    });
    return res.count;
  });

  const demoReviews = await prisma.review.deleteMany({
    where: {
      user: {
        OR: [
          { email: { endsWith: "@example.com" } },
          { email: "admin@quantumrazer.com" },
        ],
      },
    },
  });

  return {
    pen,
    kept,
    hiddenProducts: hidden,
    demoReviewsDeleted: demoReviews.count,
  };
}
