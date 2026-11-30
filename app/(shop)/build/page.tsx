import type { Metadata } from "next";

import { LaptopBuilder } from "@/components/builder/LaptopBuilder";
import { buildFromRequest, normalize, parseRequest, sanitizeConfig } from "@/lib/builder/engine";
import { getBuilderPrices } from "@/lib/builder/prices";

export const metadata: Metadata = {
  title: "Build your laptop",
  description:
    "Describe any laptop, any specs, any budget. Quantum Razer builds it with a live price, then you tweak the parts and order on WhatsApp.",
};

type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function BuildPage({ searchParams }: { searchParams: SearchParams }) {
  const prices = await getBuilderPrices();
  const q = one(searchParams.q)?.slice(0, 200).trim();

  if (q) {
    const result = buildFromRequest(parseRequest(q), prices);
    return (
      <LaptopBuilder
        prices={prices}
        initialConfig={result.config}
        initialLocked={result.locked}
        initialBudget={result.budget ?? null}
        initialNotes={result.notes}
        initialPrompt={q}
      />
    );
  }

  const params = Object.fromEntries(Object.entries(searchParams).map(([k, v]) => [k, one(v)]));
  const config = normalize(sanitizeConfig(params)).config;
  const budgetNum = Number(params.budget);
  const budget = Number.isFinite(budgetNum) && budgetNum >= 200_000 && budgetNum <= 60_000_000 ? budgetNum : null;

  return <LaptopBuilder prices={prices} initialConfig={config} initialBudget={budget} />;
}
