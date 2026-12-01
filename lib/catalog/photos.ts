import { Gender, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

/** Square crop of a free Unsplash photo (Unsplash License). */
const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=800&h=800&fit=crop&q=85`;

/**
 * Photos per product, in order. The first is the main photo; the second is
 * the one shown when a shopper hovers over the product card.
 */
export const PHOTO_PLAN: Record<string, { url: string; alt: string }[]> = {
  "laptop-stand-aluminium": [
    { url: u("1709536777126-238639005f7a"), alt: "Laptop raised on an aluminium laptop stand" },
    { url: u("1629317480826-910f729d1709"), alt: "Laptop stand holding a laptop upright, side view" },
    { url: u("1623567238235-940ff1311da7"), alt: "Adjustable laptop stand on a desk setup" },
  ],
  "x2-wireless-mouse": [
    { url: u("1707592691247-5c3a1c7ba0e3"), alt: "Slim black wireless mouse" },
    { url: u("1611532736570-dd6b097ecbb3"), alt: "Hand using a wireless mouse beside a laptop" },
  ],
  "wesley-backpack-premium": [
    { url: u("1594299447935-e5b840f54b9b"), alt: "Black laptop backpack" },
    { url: u("1548611716-f156c633d514"), alt: "Black backpack next to a laptop and accessories" },
  ],
  "gear-backpack-tech": [
    { url: u("1553062407-98eeb64c6a62"), alt: "Black laptop backpack" },
    { url: u("1667411425122-8b6be5da1c48"), alt: "Inside a laptop backpack: padded compartments" },
    { url: u("1568247067952-eab2ce84a349"), alt: "Black backpack with a laptop and everyday tech" },
  ],
};

export const LAPTOP_SLEEVE = {
  slug: "laptop-sleeve",
  name: "Laptop Sleeve",
  price: 25_000,
  description:
    "A soft, padded sleeve that keeps your laptop safe from scratches and bumps, on its own or inside your backpack. Zip closure and a front pocket for your charger, mouse or notes. Available in grey, black and blue, for 13–14\" and 15–15.6\" laptops.",
  photos: [
    { url: u("1611461527944-1a718332613b"), alt: "Laptop going into a grey felt laptop sleeve" },
    { url: u("1721800419598-67f296c67b79"), alt: "Grey laptop sleeve with a mouse in the front pocket" },
  ],
  /** 20 in stock, split across colours and sizes. */
  variants: [
    { sku: "QR-SLEEVE-GRY-14", colorName: "Grey", colorHex: "#8A8D91", size: '13–14"', stock: 4 },
    { sku: "QR-SLEEVE-GRY-156", colorName: "Grey", colorHex: "#8A8D91", size: '15–15.6"', stock: 4 },
    { sku: "QR-SLEEVE-BLK-14", colorName: "Black", colorHex: "#111111", size: '13–14"', stock: 3 },
    { sku: "QR-SLEEVE-BLK-156", colorName: "Black", colorHex: "#111111", size: '15–15.6"', stock: 3 },
    { sku: "QR-SLEEVE-BLU-14", colorName: "Blue", colorHex: "#1F3A68", size: '13–14"', stock: 3 },
    { sku: "QR-SLEEVE-BLU-156", colorName: "Blue", colorHex: "#1F3A68", size: '15–15.6"', stock: 3 },
  ],
};

/** Replace each planned product's photos with the ones above. */
export async function applyPhotoPlan() {
  const done: string[] = [];
  for (const [slug, photos] of Object.entries(PHOTO_PLAN)) {
    const product = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!product) continue;
    await prisma.$transaction([
      prisma.productImage.deleteMany({ where: { productId: product.id } }),
      prisma.productImage.createMany({
        data: photos.map((p, i) => ({
          productId: product.id,
          url: p.url,
          altText: p.alt,
          isPrimary: i === 0,
          displayOrder: i,
        })),
      }),
    ]);
    done.push(`${slug}: ${photos.length}`);
  }
  return done;
}

/** Create the laptop sleeve (in Laptop Bags) if it doesn't exist yet. */
export async function ensureLaptopSleeve(): Promise<"created" | "exists"> {
  const existing = await prisma.product.findUnique({ where: { slug: LAPTOP_SLEEVE.slug } });
  if (existing) return "exists";
  const [category, reference] = await Promise.all([
    prisma.category.findUnique({ where: { slug: "laptop-bags" } }),
    prisma.product.findUnique({ where: { slug: "wesley-backpack-premium" }, select: { currency: true } }),
  ]);
  await prisma.product.create({
    data: {
      name: LAPTOP_SLEEVE.name,
      slug: LAPTOP_SLEEVE.slug,
      description: LAPTOP_SLEEVE.description,
      categoryId: category?.id,
      brand: "Quantum Razer",
      currency: reference?.currency ?? "TSH",
      gender: Gender.UNISEX,
      isNew: true,
      isActive: true,
      variants: {
        create: LAPTOP_SLEEVE.variants.map((v) => ({
          sku: v.sku,
          colorName: v.colorName,
          colorHex: v.colorHex,
          size: v.size,
          price: new Prisma.Decimal(LAPTOP_SLEEVE.price),
          inventoryCount: v.stock,
        })),
      },
      images: {
        create: LAPTOP_SLEEVE.photos.map((p, i) => ({
          url: p.url,
          altText: p.alt,
          isPrimary: i === 0,
          displayOrder: i,
        })),
      },
    },
  });
  return "created";
}
