"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

import { auth } from "@/lib/auth";
import { DEFAULT_PRICES } from "@/lib/builder/catalog";
import { BUILDER_PRICES_TAG, saveBuilderPrices } from "@/lib/builder/prices";
import { actionClient } from "@/lib/safe-action";

const money = z.coerce.number().int().min(0).max(50_000_000);
const percent = z.coerce.number().min(1).max(300);

const PricesSchema = z.object({
  parts: z.record(money),
  brands: z.record(percent),
  refurbPercent: z.coerce.number().min(10).max(100),
});

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || !session.user.isAdmin) throw new Error("Unauthorised");
}

function refresh() {
  revalidateTag(BUILDER_PRICES_TAG);
  revalidatePath("/build");
  revalidatePath("/");
}

export const saveBuilderPricesAction = actionClient(PricesSchema, async (input) => {
  await requireAdmin();
  await saveBuilderPrices({
    parts: input.parts,
    brands: input.brands as typeof DEFAULT_PRICES.brands,
    refurbPercent: input.refurbPercent,
  });
  refresh();
  return { saved: true as const };
});

export const resetBuilderPricesAction = actionClient(z.object({}), async () => {
  await requireAdmin();
  await saveBuilderPrices(DEFAULT_PRICES);
  refresh();
  return { saved: true as const };
});
