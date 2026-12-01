"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";

import type { BuildConfig } from "@/lib/builder/catalog";
import { configOf, realOrderText, realSummary, type RealLaptop, type RealMatch } from "@/lib/builder/models";
import { whatsappLink } from "@/lib/constants";

import { LaptopVisual } from "./LaptopVisual";

const tsh = (n: number) => `TSh ${Math.round(n).toLocaleString("en-TZ")}`;
const ease = [0.16, 1, 0.3, 1] as const;

export function LaptopPhoto({ laptop, sizes }: { laptop: RealLaptop; sizes: string }) {
  if (laptop.photo) {
    return (
      <Image
        src={laptop.photo}
        alt={laptop.name}
        fill
        sizes={sizes}
        className="object-contain p-3 mix-blend-multiply"
      />
    );
  }
  // No photo yet: draw it in the laptop's own colour scheme.
  return (
    <div className="absolute inset-0 flex items-center justify-center p-4">
      <LaptopVisual config={{ ...configOf(laptop), color: laptop.brand === "apple" ? "silver" : "black" }} />
    </div>
  );
}

/**
 * Big photo of a real laptop for dark cards: the product photo on a light
 * panel, or the drawn laptop when there is no photo.
 */
export function RealLaptopStage({ match }: { match: RealMatch }) {
  const m = match.laptop;
  if (!m.photo) return <LaptopVisual config={{ ...configOf(m), color: m.brand === "apple" ? "silver" : "black" }} />;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={m.id}
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        transition={{ duration: 0.45, ease }}
        className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-white"
      >
        <Image src={m.photo} alt={m.name} fill sizes="(min-width: 1024px) 560px, 90vw" className="object-contain p-4" priority />
        <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-pill bg-[#111]/85 px-3 py-1 text-[12px] font-medium text-[#fff]">
          {m.name}
        </span>
      </motion.div>
    </AnimatePresence>
  );
}

type Props = {
  matches: RealMatch[];
  /** Which match is shown large (0 = closest). */
  pick: number;
  onPick: (index: number) => void;
  shareUrl: string;
  onUse: (config: BuildConfig, name: string) => void;
};

/** The real laptops closest to the customer's build, with order and "use these specs" buttons. */
export function RealLaptops({ matches, pick, onPick, shareUrl, onUse }: Props) {
  if (matches.length === 0) return null;
  const main = matches[Math.min(pick, matches.length - 1)];
  const others = matches.filter((m) => m !== main);
  const m = main.laptop;

  return (
    <section className="mb-8 rounded-[24px] border border-grey-200 p-4 md:p-5" aria-live="polite">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="text-[17px] font-bold">Real laptops like your build</h3>
        <span className="text-[12px] text-grey-500">Updates as you change parts</span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={m.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          transition={{ duration: 0.4, ease }}
          className="grid gap-4 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#f4f5f7]">
            <LaptopPhoto laptop={m} sizes="(min-width: 1024px) 260px, 90vw" />
            <span className="absolute left-3 top-3 rounded-pill bg-black px-2.5 py-1 text-[11px] font-semibold text-white">
              {pick === 0 ? "Closest match" : "Also close"}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-[12px] uppercase tracking-[0.08em] text-grey-500">
              {m.condition === "refurb" ? "Refurbished · Grade A" : "Brand new"}
            </p>
            <h4 className="mt-1 text-[20px] font-black leading-tight">{m.name}</h4>
            <p className="mt-1.5 text-[13px] leading-snug text-grey-500">{realSummary(m)}</p>
            <p className="mt-3 text-[22px] font-black">{tsh(main.price)}</p>
            {main.differences.length > 0 ? (
              <ul className="mt-2 space-y-0.5 text-[12px] text-grey-500">
                {main.differences.map((d) => (
                  <li key={d}>≠ {d}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[12px] font-medium text-[#1d7a46]">Matches your build</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={whatsappLink(realOrderText(m, main.price, shareUrl))}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 items-center rounded-pill bg-[#25D366] px-4 text-[13px] font-semibold text-black transition-opacity hover:opacity-90"
              >
                Order this laptop
              </a>
              {main.differences.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUse(configOf(m), m.name)}
                  className="h-10 rounded-pill border border-grey-200 px-4 text-[13px] transition-colors hover:border-black"
                >
                  Use its specs
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {others.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-grey-200 pt-4">
          {others.map((o) => (
            <button
              key={o.laptop.id}
              type="button"
              onClick={() => onPick(matches.indexOf(o))}
              className="flex items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-[#f4f5f7]"
            >
              <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#f4f5f7]">
                <LaptopPhoto laptop={o.laptop} sizes="64px" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold">{o.laptop.name}</span>
                <span className="block text-[12px] text-grey-500">{tsh(o.price)}</span>
              </span>
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 text-[11px] text-grey-500">
        Typical configurations. Exact spec, colour and price are confirmed on WhatsApp before you pay.
      </p>
    </section>
  );
}
