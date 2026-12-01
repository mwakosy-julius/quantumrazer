import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/prisma";

export type NavItem = { label: string; href: string };

/** Menu label and link per store category, in menu order. */
const CATEGORY_NAV: { slug: string; label: string }[] = [
  { slug: "laptops", label: "Laptops" },
  { slug: "laptop-bags", label: "Backpacks" },
  { slug: "accessories", label: "Accessories" },
  { slug: "gadgets", label: "Gadgets" },
];

const SHOP_ALL: NavItem = { label: "Shop All", href: "/products" };
const BUILD: NavItem = { label: "Build a Laptop", href: "/build" };

/** Category slugs that have at least one product for sale and in stock. */
export const getInStockCategorySlugs = unstable_cache(
  async (): Promise<string[]> => {
    const cats = await prisma.category.findMany({
      where: {
        products: {
          some: {
            isActive: true,
            variants: { some: { inventoryCount: { gt: 0 } } },
          },
        },
      },
      select: { slug: true },
    });
    return cats.map((c) => c.slug);
  },
  ["in-stock-category-slugs"],
  { tags: ["products"], revalidate: 300 },
);

/** Shop links: "Shop All", the laptop builder, then each category that currently has stock. The top bar leaves out the builder; the footer keeps it. */
export async function getShopNav(): Promise<NavItem[]> {
  try {
    const have = new Set(await getInStockCategorySlugs());
    return [
      SHOP_ALL,
      BUILD,
      ...CATEGORY_NAV.filter((c) => have.has(c.slug)).map((c) => ({
        label: c.label,
        href: `/products?category=${c.slug}`,
      })),
    ];
  } catch {
    return [SHOP_ALL, BUILD];
  }
}
