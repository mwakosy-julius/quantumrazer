"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  availableNarratives,
  getNextNarrative,
  isNarrativeId,
  type NarrativeId,
  type ReviewSummary,
} from "@/lib/narratives";

const NARRATIVE_STORAGE_KEY = "qr_narrative_v2";

import Link from "next/link";

import { ProductRow } from "@/components/product/ProductRow";
import type { ProductSummary } from "@/types";

import { CategoryGrid } from "./CategoryGrid";
import { ProductFinder } from "./ProductFinder";
import { VideoHero } from "./VideoHero";

type Props = {
  latestProducts?: ProductSummary[];
  reviewSummary?: ReviewSummary | null;
  /** Category slugs with products in stock (null = unknown, show everything). */
  inStockCategories?: string[] | null;
};

export function HomePageClient({ latestProducts = [], reviewSummary = null, inStockCategories = null }: Props) {
  const order = useMemo(() => availableNarratives(inStockCategories), [inStockCategories]);
  const [narrativeId, setNarrativeId] = useState<NarrativeId>(order[0]);

  useEffect(() => {
    let previous: NarrativeId | null = null;
    try {
      const raw = localStorage.getItem(NARRATIVE_STORAGE_KEY);
      if (raw && isNarrativeId(raw)) previous = raw;
    } catch {
      /* private mode */
    }
    const next = getNextNarrative(previous, order);
    setNarrativeId(next);
    try {
      localStorage.setItem(NARRATIVE_STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, [order]);

  const persist = useCallback((id: NarrativeId) => {
    setNarrativeId(id);
    try {
      localStorage.setItem(NARRATIVE_STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
    >
      <VideoHero narrativeId={narrativeId} onNarrativeChange={persist} reviewSummary={reviewSummary} order={order} />
      <ProductFinder />
      {latestProducts.length > 0 && (
        <section className="mx-auto max-w-content px-6 py-14 md:px-[var(--content-padding)]">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="text-[24px] font-bold text-black md:text-[28px]">Just In</h2>
            <Link href="/products?sort=newest" className="shrink-0 text-[15px] text-black underline">
              Shop all
            </Link>
          </div>
          <ProductRow products={latestProducts} label="Just In products" />
        </section>
      )}
      <CategoryGrid narrativeId={narrativeId} inStockCategories={inStockCategories} />
    </motion.main>
  );
}
