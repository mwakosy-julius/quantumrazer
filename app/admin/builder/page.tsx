import { BuilderPricesForm } from "@/components/admin/BuilderPricesForm";
import { getBuilderPrices } from "@/lib/builder/prices";

export const dynamic = "force-dynamic";

export default async function AdminBuilderPage() {
  const prices = await getBuilderPrices();
  return (
    <div style={{ fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif' }}>
      <h1 className="text-[24px] font-bold text-[#111111]">Laptop builder prices</h1>
      <p className="mt-1 text-[14px] text-[#6B7280]">
        What each part adds to the price customers see on the Build a Laptop page.
      </p>
      <BuilderPricesForm initial={prices} />
    </div>
  );
}
