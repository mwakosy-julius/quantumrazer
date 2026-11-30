"use client";

import { useState } from "react";
import toast from "react-hot-toast";

import { resetBuilderPricesAction, saveBuilderPricesAction } from "@/actions/builder.actions";
import { BRANDS, PART_GROUPS, type BuilderPrices } from "@/lib/builder/catalog";

const input =
  "h-9 w-36 rounded-md border border-[#E5E7EB] px-2 text-right text-[14px] outline-none focus:border-[#111111]";

export function BuilderPricesForm({ initial }: { initial: BuilderPrices }) {
  const [prices, setPrices] = useState<BuilderPrices>(initial);
  const [busy, setBusy] = useState(false);

  const setPart = (key: string, v: string) =>
    setPrices((p) => ({ ...p, parts: { ...p.parts, [key]: Math.max(0, Math.round(Number(v) || 0)) } }));
  const setBrand = (key: string, v: string) =>
    setPrices((p) => ({ ...p, brands: { ...p.brands, [key]: Number(v) || 100 } }));

  const save = async () => {
    setBusy(true);
    const res = await saveBuilderPricesAction(prices);
    setBusy(false);
    if (res?.serverError) return toast.error(res.serverError);
    if (res?.validationErrors) return toast.error("Check the numbers: one of them is out of range.");
    toast.success("Prices saved. The builder uses them now.");
  };

  const reset = async () => {
    if (!window.confirm("Put every builder price back to the original estimates?")) return;
    setBusy(true);
    const res = await resetBuilderPricesAction({});
    setBusy(false);
    if (res?.serverError) return toast.error(res.serverError);
    window.location.reload();
  };

  return (
    <div className="mt-6 space-y-6">
      <section className="rounded-lg border border-[#E5E7EB] bg-white p-5 text-[14px] text-[#374151]">
        A laptop&apos;s price is the sum of its parts below, times the brand percent, times the refurbished percent
        when refurbished. It is rounded to the nearest TSh 10,000. Customers see it as an estimate and confirm with you
        on WhatsApp.
      </section>

      {PART_GROUPS.map(({ group, title, options }) => (
        <section key={group} className="rounded-lg border border-[#E5E7EB] bg-white p-5">
          <h2 className="text-[16px] font-semibold text-[#111111]">{title}</h2>
          <table className="mt-3 w-full text-[14px]">
            <tbody>
              {options.map((o) => {
                const key = `${group}:${o.id}`;
                return (
                  <tr key={key} className="border-t border-[#F3F4F6]">
                    <td className="py-2 pr-2 text-[#111111]">{o.label}</td>
                    <td className="py-2 text-right">
                      <label className="sr-only" htmlFor={key}>{`${title}: ${o.label} price`}</label>
                      <span className="mr-2 text-[#6B7280]">TSh</span>
                      <input
                        id={key}
                        type="number"
                        min={0}
                        step={10000}
                        className={input}
                        value={prices.parts[key] ?? 0}
                        onChange={(e) => setPart(key, e.target.value)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {group === "size" && (
            <p className="mt-2 text-[12px] text-[#6B7280]">Screen size covers the body: case, keyboard, battery and Windows.</p>
          )}
        </section>
      ))}

      <section className="rounded-lg border border-[#E5E7EB] bg-white p-5">
        <h2 className="text-[16px] font-semibold text-[#111111]">Brand and condition</h2>
        <table className="mt-3 w-full text-[14px]">
          <tbody>
            {BRANDS.map((b) => (
              <tr key={b.id} className="border-t border-[#F3F4F6]">
                <td className="py-2 pr-2 text-[#111111]">{b.label}</td>
                <td className="py-2 text-right">
                  <input
                    aria-label={`${b.label} price percent`}
                    type="number"
                    min={1}
                    max={300}
                    className={input}
                    value={prices.brands[b.id] ?? 100}
                    onChange={(e) => setBrand(b.id, e.target.value)}
                  />
                  <span className="ml-2 text-[#6B7280]">%</span>
                </td>
              </tr>
            ))}
            <tr className="border-t border-[#F3F4F6]">
              <td className="py-2 pr-2 text-[#111111]">Refurbished (Grade A), as % of new</td>
              <td className="py-2 text-right">
                <input
                  aria-label="Refurbished percent"
                  type="number"
                  min={10}
                  max={100}
                  className={input}
                  value={prices.refurbPercent}
                  onChange={(e) => setPrices((p) => ({ ...p, refurbPercent: Number(e.target.value) || 70 }))}
                />
                <span className="ml-2 text-[#6B7280]">%</span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <div className="flex gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={save}
          className="h-10 rounded-md bg-[#111111] px-5 text-[14px] font-medium text-white disabled:opacity-50"
        >
          {busy ? "Saving…" : "Save prices"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={reset}
          className="h-10 rounded-md border border-[#E5E7EB] bg-white px-5 text-[14px] disabled:opacity-50"
        >
          Reset to estimates
        </button>
        <a href="/build" target="_blank" className="ml-auto self-center text-[14px] underline">
          Open the builder
        </a>
      </div>
    </div>
  );
}
