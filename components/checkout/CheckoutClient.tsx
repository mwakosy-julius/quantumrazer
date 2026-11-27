"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";

import { startSnippeCheckoutAction } from "@/actions/order.actions";
import { QuantumRazerLogo } from "@/components/brand/QuantumRazerLogo";
import { whatsappLink } from "@/lib/constants";
import type { CheckoutCartLine } from "@/lib/data/cart";
import {
  formatMoney,
  FREE_SHIPPING_MIN_SUBTOTAL,
  SHIPPING_EXPRESS,
  SHIPPING_NEXT_DAY,
  shippingCostForMethod,
} from "@/lib/currency";

type ShipMethod = "standard" | "express" | "next_day";
type Field = "fullName" | "phone" | "email" | "address" | "city";

const inputClass =
  "h-12 w-full rounded-brand border border-grey-300 bg-white px-4 text-[16px] text-black outline-none focus:border-black";

export function CheckoutClient({ lines, subtotal }: { lines: CheckoutCartLine[]; subtotal: number }) {
  const { data: session } = useSession();
  const user = session?.user as { name?: string | null; firstName?: string | null; email?: string | null } | undefined;

  const [form, setForm] = useState<Record<Field, string>>({
    fullName: user?.name ?? user?.firstName ?? "",
    phone: "",
    email: user?.email ?? "",
    address: "",
    city: "Dar es Salaam",
  });
  const [shippingMethod, setShippingMethod] = useState<ShipMethod>("standard");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});

  const shippingCost = shippingCostForMethod(shippingMethod, subtotal);
  const total = Math.round(subtotal + shippingCost);

  const set = (key: Field) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const pay = async () => {
    setError(null);
    setFieldErrors({});
    setLoading(true);
    try {
      const res = await startSnippeCheckoutAction({ ...form, shippingMethod });
      const v = res?.validationErrors as Partial<Record<Field, string[]>> | undefined;
      if (v && Object.keys(v).length > 0) {
        const errs: Partial<Record<Field, string>> = {};
        for (const k of Object.keys(v) as Field[]) errs[k] = v[k]?.[0];
        setFieldErrors(errs);
        setLoading(false);
        return;
      }
      if (res?.serverError) {
        setError(res.serverError);
        setLoading(false);
        return;
      }
      if (res?.data?.checkoutUrl) {
        window.location.href = res.data.checkoutUrl;
        return;
      }
      setError("We couldn't open the payment page. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setLoading(false);
  };

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-content px-6 py-12 md:px-[var(--content-padding)]">
        <p className="text-grey-500">Your bag is empty.</p>
      </div>
    );
  }

  const field = (key: Field, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`co-${key}`} className="mb-1.5 block text-[13px] font-medium text-black">
        {label}
      </label>
      <input id={`co-${key}`} className={inputClass} value={form[key]} onChange={set(key)} {...props} />
      {fieldErrors[key] && <p className="mt-1 text-[13px] text-[#D30005]">{fieldErrors[key]}</p>}
    </div>
  );

  return (
    <div className="bg-white">
      <div className="mx-auto grid max-w-content gap-0 lg:grid-cols-[55%_45%]">
        <div className="px-6 py-12 md:pl-[var(--content-padding)] md:pr-12 lg:py-12">
          <div className="mb-10">
            <QuantumRazerLogo size="nav" theme="light" href="/" />
          </div>

          <h1 className="text-[22px] font-bold text-black">Checkout</h1>
          <p className="mt-2 text-[15px] leading-[1.7] text-grey-500">
            Enter your details, then pay securely on Snippe with M-Pesa, Mixx by Yas, Airtel Money, Halotel or card.
          </p>

          <form
            className="mt-8 max-w-md space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void pay();
            }}
          >
            <h2 className="text-[18px] font-bold text-black">Your details</h2>
            {field("fullName", "Full name", { autoComplete: "name", placeholder: "e.g. Asha Juma" })}
            {field("phone", "Mobile number", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "0687 408 191" })}
            {field("email", "Email (optional, for your receipt)", { type: "email", autoComplete: "email" })}

            <h2 className="pt-4 text-[18px] font-bold text-black">Delivery</h2>
            {field("address", "Area / street", { autoComplete: "street-address", placeholder: "e.g. Mwenge, near the bus stand" })}
            {field("city", "City", { autoComplete: "address-level2" })}

            <div className="space-y-3 pt-2">
              {(
                [
                  ["standard", `Standard — free over ${formatMoney(FREE_SHIPPING_MIN_SUBTOTAL)}`],
                  ["express", `Express — ${formatMoney(SHIPPING_EXPRESS)}`],
                  ["next_day", `Next day — ${formatMoney(SHIPPING_NEXT_DAY)}`],
                ] as const
              ).map(([id, label]) => (
                <label key={id} className="flex cursor-pointer gap-3 rounded-brand border border-grey-300 p-4 hover:border-black">
                  <input type="radio" name="ship" checked={shippingMethod === id} onChange={() => setShippingMethod(id)} />
                  <span className="text-[15px] text-black">{label}</span>
                </label>
              ))}
            </div>

            {error && (
              <p className="text-[14px] text-[#D30005]" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="mt-4 flex h-[52px] w-full items-center justify-center rounded-pill bg-black text-[16px] font-medium text-white transition-colors hover:bg-grey-700 disabled:opacity-50"
              disabled={loading}
            >
              {loading ? "Opening payment…" : `Pay ${formatMoney(total)}`}
            </button>
            <p className="text-center text-[13px] text-grey-500">
              Prefer to order by chat?{" "}
              <a href={whatsappLink("Hello Quantum Razer, I'd like to place an order.")} target="_blank" rel="noopener noreferrer" className="underline">
                Order on WhatsApp
              </a>
            </p>
          </form>
        </div>

        <aside className="bg-grey-100 px-6 py-12 md:px-12 lg:sticky lg:top-0 lg:min-h-screen lg:self-start">
          <p className="text-[15px] font-bold text-black">Order summary</p>
          <ul className="mt-6 space-y-3 text-[15px] text-black">
            {lines.map((l) => (
              <li key={l.itemId} className="flex justify-between gap-2">
                <span className="truncate text-grey-500">
                  {l.productName} × {l.quantity}
                </span>
                <span>{formatMoney(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 space-y-2 border-t border-grey-200 pt-6 text-[15px]">
            <div className="flex justify-between text-black">
              <span>Subtotal</span>
              <span>{formatMoney(subtotal)}</span>
            </div>
            <div className="flex justify-between text-black">
              <span>Delivery</span>
              <span>{shippingCost === 0 ? "Free" : formatMoney(shippingCost)}</span>
            </div>
            <div className="flex justify-between border-t border-grey-200 pt-4 font-bold text-black">
              <span>Total</span>
              <span>{formatMoney(total)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
