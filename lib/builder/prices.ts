import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/prisma";

import { DEFAULT_PRICES, mergePrices, type BuilderPrices } from "./catalog";

/**
 * Builder prices are kept as JSON in a hidden (inactive) collection, so no
 * database change is needed. Inactive collections never show in the shop.
 */
export const BUILDER_PRICES_HANDLE = "__builder-prices";
export const BUILDER_PRICES_TAG = "builder-prices";

export const getBuilderPrices = unstable_cache(
  async (): Promise<BuilderPrices> => {
    if (!process.env.DATABASE_URL?.trim()) return DEFAULT_PRICES;
    try {
      const row = await prisma.collection.findUnique({
        where: { handle: BUILDER_PRICES_HANDLE },
        select: { description: true },
      });
      return mergePrices(row?.description ? JSON.parse(row.description) : null);
    } catch {
      return DEFAULT_PRICES;
    }
  },
  ["builder-prices-v1"],
  { tags: [BUILDER_PRICES_TAG], revalidate: 3600 },
);

export async function saveBuilderPrices(prices: BuilderPrices): Promise<void> {
  const clean = mergePrices(prices);
  await prisma.collection.upsert({
    where: { handle: BUILDER_PRICES_HANDLE },
    create: {
      handle: BUILDER_PRICES_HANDLE,
      name: "Laptop builder prices (internal)",
      description: JSON.stringify(clean),
      isActive: false,
      sortOrder: 9999,
    },
    update: { description: JSON.stringify(clean), isActive: false },
  });
}
