"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  searchProductsQuick,
  type QuickSearchItem,
} from "@/actions/search.actions";
import { LaptopVisual } from "@/components/builder/LaptopVisual";
import { LaptopPhoto, RealLaptopStage } from "@/components/builder/RealLaptops";
import { DEFAULT_PRICES, type BuilderPrices } from "@/lib/builder/catalog";
import { buildFromRequest, describe, parseRequest } from "@/lib/builder/engine";
import { matchRealLaptops } from "@/lib/builder/models";
import { whatsappLink } from "@/lib/constants";
import { imgProductCardPrimary } from "@/lib/images";

const HEADING_WORDS = ["What", "are", "you", "looking", "for?"] as const;
const QUICK_TERMS = [
  "Gaming laptop under 3M",
  "Student laptop",
  "Mouse",
  "Laptop Stand",
  "Backpack",
] as const;

type Status = "idle" | "loading" | "done" | "error";

/**
 * Search-first entry point: type what you want and matching products
 * animate in underneath, without leaving the page.
 */
export function ProductFinder({ builderPrices = DEFAULT_PRICES }: { builderPrices?: BuilderPrices }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<QuickSearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const requestId = useRef(0);

  const term = query.trim();

  // Describe-a-laptop: build a machine from the text as the customer types.
  const built = useMemo(() => {
    if (term.length < 3) return null;
    const parsed = parseRequest(term);
    if (!parsed.laptopIntent) return null;
    const result = buildFromRequest(parsed, builderPrices);
    const real = matchRealLaptops(result.config, builderPrices, result.budget, 1)[0] ?? null;
    return { config: result.config, info: describe(result.config, builderPrices), real };
  }, [term, builderPrices]);
  const buildHref = `/build?q=${encodeURIComponent(term)}`;

  useEffect(() => {
    if (term.length < 2) {
      requestId.current += 1;
      setItems([]);
      setTotal(0);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    const id = ++requestId.current;
    const timer = setTimeout(() => {
      searchProductsQuick(term)
        .then((res) => {
          if (id !== requestId.current) return;
          setItems(res.items);
          setTotal(res.total);
          setStatus("done");
        })
        .catch(() => {
          if (id !== requestId.current) return;
          setItems([]);
          setTotal(0);
          setStatus("error");
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [term]);

  const hasResults = status !== "idle" || built != null;
  const seeAllHref = `/search?q=${encodeURIComponent(term)}`;

  const ease = [0.16, 1, 0.3, 1] as const;
  const rise = {
    hidden: reduceMotion ? { opacity: 0 } : { opacity: 0, y: 36 },
    show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
  };

  return (
    <div id="find" className="scroll-mt-[var(--nav-height)] bg-black">
      <section
        className={`rounded-t-[28px] bg-white px-6 pb-12 md:px-[var(--content-padding)] md:pb-16 ${
          hasResults
            ? "pt-12 md:pt-16"
            : "flex min-h-[calc(100dvh-var(--nav-height))] flex-col justify-center pt-12 md:pt-16"
        }`}
      >
        <motion.div
          className="mx-auto w-full max-w-3xl text-center"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          variants={{
            hidden: {},
            show: {
              transition: {
                staggerChildren: reduceMotion ? 0 : 0.12,
                delayChildren: 0.05,
              },
            },
          }}
        >
          <h2 className="text-[34px] font-black leading-[1.05] text-black md:text-[56px]">
            {HEADING_WORDS.map((word, i) => (
              <span
                key={i}
                className="inline-block overflow-hidden pb-[0.12em] align-bottom"
              >
                <motion.span
                  className="inline-block"
                  variants={{
                    hidden: reduceMotion ? { opacity: 0 } : { y: "110%" },
                    show: {
                      y: 0,
                      opacity: 1,
                      transition: { duration: 0.75, ease },
                    },
                  }}
                >
                  {word}
                  {i < HEADING_WORDS.length - 1 ? "\u00A0" : ""}
                </motion.span>
              </span>
            ))}
          </h2>
          <motion.p
            variants={rise}
            className="mt-3 text-[15px] text-grey-500 md:text-[17px]"
          >
            Search the shop, or describe any laptop and we&apos;ll build it.
          </motion.p>

          <motion.form
            role="search"
            variants={{
              hidden: reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 36, scaleX: 0.55 },
              show: {
                opacity: 1,
                y: 0,
                scaleX: 1,
                transition: { duration: 0.8, ease },
              },
            }}
            className="mt-7 flex items-center gap-3 rounded-pill border border-grey-200 bg-white py-2 pl-5 pr-2 shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-colors focus-within:border-black"
            onSubmit={(e) => {
              e.preventDefault();
              if (!term) return;
              // Laptop requests go straight to the laptop builder.
              router.push(built ? buildHref : seeAllHref);
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              className="shrink-0 text-grey-500"
              aria-hidden
            >
              <circle
                cx="10.5"
                cy="10.5"
                r="6.5"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="m16 16 4.5 4.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Backpack, mouse… or “laptop for editing, 2.5M”"
              aria-label="Search products or describe a laptop"
              className="[&::-webkit-search-cancel-button]:hidden h-12 min-w-0 flex-1 border-0 bg-transparent text-[16px] text-black outline-none placeholder:text-grey-300"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                className="flex h-11 w-11 shrink-0 items-center justify-center text-grey-500 hover:text-black"
                onClick={() => setQuery("")}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
                  <path
                    d="M6 6l12 12M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
            <button
              type="submit"
              className="h-12 shrink-0 rounded-pill bg-black px-5 text-[15px] font-medium text-white transition-opacity hover:opacity-80"
            >
              Search
            </button>
          </motion.form>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {QUICK_TERMS.map((t) => (
              <motion.button
                key={t}
                type="button"
                variants={{
                  hidden: reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 18, scale: 0.9 },
                  show: {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    transition: { duration: 0.5, ease },
                  },
                }}
                onClick={() => {
                  if (parseRequest(t).laptopIntent) router.push(`/build?q=${encodeURIComponent(t)}`);
                  else setQuery(t);
                }}
                className={`min-h-[40px] rounded-pill border px-4 text-[14px] transition-colors ${
                  term.toLowerCase() === t.toLowerCase()
                    ? "border-black bg-black text-white"
                    : "border-grey-200 bg-white text-black hover:border-black"
                }`}
              >
                {t}
              </motion.button>
            ))}
          </div>

          <motion.div variants={rise} className="mt-6">
            <Link
              href="/build"
              className="group inline-flex items-center gap-2 text-[15px] font-medium text-black"
            >
              <span className="rounded-pill bg-black px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-white">
                New
              </span>
              Build your own laptop
              <span className="transition-transform group-hover:translate-x-1" aria-hidden>
                →
              </span>
            </Link>
          </motion.div>
        </motion.div>

        <div className="mx-auto w-full max-w-content" aria-live="polite">
          <AnimatePresence initial={false}>
            {built && (
              <motion.div
                key="built"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.55, ease }}
                className="mt-10"
              >
                <Link
                  href={buildHref}
                  className="group grid items-center gap-6 overflow-hidden rounded-[24px] bg-[#0c0c0e] p-5 text-white md:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] md:p-8"
                >
                  {built.real ? <RealLaptopStage match={built.real} /> : <LaptopVisual config={built.config} />}
                  <div className="text-left">
                    <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-[#fff]/55">
                      Built for you
                    </p>
                    <h3 className="mt-2 text-[26px] font-black leading-tight md:text-[34px]">
                      {built.info.name}
                    </h3>
                    <p className="mt-1.5 text-[14px] text-[#fff]/70">{built.info.summary}</p>
                    <p className="mt-4 text-[30px] font-black leading-none md:text-[36px]">
                      TSh {built.info.price.toLocaleString("en-TZ")}
                    </p>
                    <p className="mt-1 text-[13px] text-[#fff]/55">Estimated · free delivery</p>
                    {built.real && (
                      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-2 pr-4 text-black">
                        <span className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#f4f5f7]">
                          <LaptopPhoto laptop={built.real.laptop} sizes="80px" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11px] uppercase tracking-[0.08em] text-grey-500">
                            Real laptop like this
                          </span>
                          <span className="block truncate text-[14px] font-semibold">{built.real.laptop.name}</span>
                          <span className="block text-[12px] text-grey-500">
                            TSh {built.real.price.toLocaleString("en-TZ")}
                          </span>
                        </span>
                      </div>
                    )}
                    <span className="mt-5 inline-flex h-12 items-center gap-2 rounded-pill bg-white px-5 text-[15px] font-semibold text-black transition-transform group-hover:translate-x-1">
                      Customise it <span aria-hidden>→</span>
                    </span>
                  </div>
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence mode="wait" initial={false}>
            {status === "loading" && items.length === 0 && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4"
              >
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="aspect-[4/5] animate-pulse rounded-brand bg-grey-100"
                  />
                ))}
              </motion.div>
            )}

            {items.length > 0 && (
              <motion.div
                key={`results-${term}`}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                variants={{
                  hidden: {},
                  show: {
                    transition: { staggerChildren: reduceMotion ? 0 : 0.06 },
                  },
                }}
                className={`mt-10 transition-opacity ${status === "loading" ? "opacity-60" : "opacity-100"}`}
              >
                <div className="mb-5 flex items-end justify-between gap-4">
                  <p className="text-[15px] text-grey-500">
                    {total} {total === 1 ? "match" : "matches"} for “{term}”
                  </p>
                  {total > items.length && (
                    <Link
                      href={seeAllHref}
                      className="shrink-0 text-[15px] text-black underline"
                    >
                      See all {total}
                    </Link>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
                  {items.map((p) => (
                    <motion.div
                      key={p.slug}
                      variants={{
                        hidden: reduceMotion
                          ? { opacity: 0 }
                          : { opacity: 0, y: 28, scale: 0.96 },
                        show: {
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          transition: {
                            duration: 0.45,
                            ease: [0.16, 1, 0.3, 1],
                          },
                        },
                      }}
                    >
                      <Link
                        href={`/products/${p.slug}`}
                        className="group block text-left"
                      >
                        <div className="relative aspect-square overflow-hidden rounded-brand bg-grey-100">
                          {p.imageUrl && (
                            <Image
                              src={imgProductCardPrimary(p.imageUrl)}
                              alt={p.name}
                              fill
                              sizes="(max-width:768px) 50vw, 25vw"
                              className="object-contain transition-transform duration-300 ease-out group-hover:scale-105"
                            />
                          )}
                        </div>
                        <p className="mt-3 text-[12px] font-medium uppercase tracking-[0.04em] text-grey-500">
                          {p.brand}
                        </p>
                        <h3 className="line-clamp-2 text-[15px] font-medium leading-snug text-black">
                          {p.name}
                        </h3>
                        {p.spec && (
                          <p className="line-clamp-1 text-[13px] text-grey-500">
                            {p.spec}
                          </p>
                        )}
                        <p className="mt-1 text-[15px] text-black">
                          {p.comparePrice && (
                            <span className="mr-2 text-grey-500 line-through">
                              {p.comparePrice}
                            </span>
                          )}
                          {p.price ?? "Ask for price"}
                        </p>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {(status === "done" || status === "error") &&
              items.length === 0 &&
              !built && (
                <motion.p
                  key="empty"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-10 text-center text-[15px] text-black"
                >
                  {status === "error"
                    ? "Search isn't working right now. "
                    : `Nothing matches “${term}” yet. `}
                  <a
                    href={whatsappLink(
                      `Hello Quantum Razer, I'm looking for: ${term}`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    Ask us on WhatsApp
                  </a>{" "}
                  and we&apos;ll check for you.
                </motion.p>
              )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
