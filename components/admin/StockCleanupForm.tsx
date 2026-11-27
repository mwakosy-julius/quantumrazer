"use client";

import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";

import { applyStockCleanupAction } from "@/actions/admin.actions";

export type KeepVariant = {
  variantId: string;
  productName: string;
  option: string;
  price: number;
  stock: number;
  currentStock: number;
};

const input = "h-9 w-28 rounded-md border border-[#E5E7EB] px-2 text-[14px] outline-none focus:border-[#111111]";

export function StockCleanupForm({ keep, toHide }: { keep: KeepVariant[]; toHide: { name: string; isActive: boolean }[] }) {
  const [rows, setRows] = useState(keep);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const update = (i: number, key: "price" | "stock", value: string) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, [key]: Math.max(0, Math.round(Number(value) || 0)) } : row)));

  const apply = async () => {
    const visible = toHide.filter((p) => p.isActive).length;
    if (!window.confirm(`Keep ${new Set(rows.map((r) => r.productName)).size} products and hide ${visible} others?`)) return;
    setBusy(true);
    const res = await applyStockCleanupAction({
      keep: rows.map((r) => ({ variantId: r.variantId, price: r.price, stock: r.stock })),
    });
    setBusy(false);
    if (res?.serverError) return toast.error(res.serverError);
    const msg = `Done: ${res?.data?.kept} products for sale, ${res?.data?.hidden} hidden.`;
    toast.success(msg);
    setDone(msg);
  };

  return (
    <div className="mt-6 space-y-8">
      <section className="rounded-lg border border-[#E5E7EB] bg-white p-5">
        <h2 className="text-[16px] font-semibold text-[#111111]">Keep for sale</h2>
        <table className="mt-3 w-full text-[14px]">
          <thead>
            <tr className="text-left text-[12px] uppercase tracking-wide text-[#6B7280]">
              <th className="py-2">Product</th>
              <th className="py-2">Colour</th>
              <th className="py-2">Price (TSh)</th>
              <th className="py-2">In stock</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.variantId} className="border-t border-[#F3F4F6]">
                <td className="py-2 pr-2 text-[#111111]">{r.productName}</td>
                <td className="py-2 pr-2">{r.option}</td>
                <td className="py-2 pr-2">
                  <input className={input} type="number" min={0} value={r.price} onChange={(e) => update(i, "price", e.target.value)} />
                </td>
                <td className="py-2">
                  <input className={input} type="number" min={0} value={r.stock} onChange={(e) => update(i, "stock", e.target.value)} />
                  <span className="ml-2 text-[12px] text-[#9CA3AF]">now {r.currentStock}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-[13px] text-[#6B7280]">
          Set a colour to 0 if you don&apos;t have it; customers then see it as sold out.
        </p>
      </section>

      <section className="rounded-lg border border-[#E5E7EB] bg-white p-5">
        <h2 className="text-[16px] font-semibold text-[#111111]">Hide from the website ({toHide.length})</h2>
        <ul className="mt-3 columns-1 gap-6 text-[13px] text-[#6B7280] sm:columns-2">
          {toHide.map((p) => (
            <li key={p.name} className="break-inside-avoid py-0.5">
              {p.name}
              {!p.isActive && " (already hidden)"}
            </li>
          ))}
        </ul>
      </section>

      {done ? (
        <p className="rounded-md bg-[#DCFCE7] p-4 text-[14px] text-[#166534]">
          {done} <Link href="/admin/products" className="underline">Go to Products</Link>
        </p>
      ) : (
        <button
          type="button"
          onClick={() => void apply()}
          disabled={busy}
          className="h-11 rounded-md bg-[#111111] px-6 text-[14px] font-medium text-white disabled:opacity-50"
        >
          {busy ? "Applying…" : "Apply stock clean-up"}
        </button>
      )}
    </div>
  );
}
