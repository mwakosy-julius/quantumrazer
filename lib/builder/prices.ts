import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/prisma";

import { mergePrices, type BuilderPrices } from "./catalog";

/**
 * Builder prices are kept as JSON in a hidden (inactive) collection, so no
 * database change is needed. Inactive collections never show in the shop.
 */
export const BUILDER_PRICES_HANDLE = "__builder-prices";
export const BUILDER_PRICES_TAG = "builder-prices";

/** The saved JSON only; defaults are merged in after the cache, so new parts and brands always get a price. */
const getSavedPrices = unstable_cache(
  async (): Promise<unknown> => {
    if (!process.env.DATABASE_URL?.trim()) return null;
    try {
      const row = await prisma.collection.findUnique({
        where: { handle: BUILDER_PRICES_HANDLE },
        select: { description: true },
      });
      return row?.description ? JSON.parse(row.description) : null;
    } catch {
      return null;
    }
  },
  ["builder-prices-saved-v2"],
  { tags: [BUILDER_PRICES_TAG], revalidate: 3600 },
);

export async function getBuilderPrices(): Promise<BuilderPrices> {
  return mergePrices(await getSavedPrices());
}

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
