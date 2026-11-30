import { HomePageClient } from "@/components/home/HomePageClient";
import { getBuilderPrices } from "@/lib/builder/prices";
import { getProducts } from "@/lib/data/products";
import { mapProductListRowToSummary } from "@/lib/mappers/product";
import type { ReviewSummary } from "@/lib/narratives";
import { getInStockCategorySlugs } from "@/lib/nav";
import { prisma } from "@/lib/prisma";
import { ProductFilterSchema } from "@/lib/validations";
import type { ProductSummary } from "@/types";

export const revalidate = 3600;

export default async function HomePage() {
  let latest: ProductSummary[] = [];
  try {
    const filters = ProductFilterSchema.parse({
      page: 1,
      limit: 12,
      sort: "newest",
    });
    const { products } = await getProducts(filters);
    latest = products.map(mapProductListRowToSummary);
  } catch {
    latest = [];
  }

  let reviewSummary: ReviewSummary | null = null;
  try {
    // Real customer reviews only: skip demo accounts and products no longer for sale.
    const agg = await prisma.review.aggregate({
      where: {
        product: { isActive: true },
        user: {
          NOT: [
            { email: { endsWith: "@example.com" } },
            { email: "admin@quantumrazer.com" },
          ],
        },
      },
      _avg: { rating: true },
      _count: { _all: true },
    });
    if (agg._count._all > 0 && agg._avg.rating != null) {
      reviewSummary = { average: agg._avg.rating, count: agg._count._all };
    }
  } catch {
    reviewSummary = null;
  }

  let inStockCategories: string[] | null = null;
  try {
    inStockCategories = await getInStockCategorySlugs();
  } catch {
    inStockCategories = null;
  }

  const builderPrices = await getBuilderPrices();

  return (
    <HomePageClient
      builderPrices={builderPrices}
      latestProducts={latest}
      reviewSummary={reviewSummary}
      inStockCategories={inStockCategories}
    />
  );
}
