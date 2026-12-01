"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useReducedMotion,
} from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  BRANDS,
  COLORS,
  PART_GROUPS,
  PURPOSES,
  type BuildConfig,
  type BuilderPrices,
  type ConfigKey,
  type PartGroup,
  type Purpose,
} from "@/lib/builder/catalog";
import {
  buildFromRequest,
  configToQuery,
  defaultConfig,
  describe,
  fitToBudget,
  normalize,
  parseRequest,
  priceOf,
  whatsappOrderText,
} from "@/lib/builder/engine";
import { matchRealLaptops } from "@/lib/builder/models";
import { whatsappLink } from "@/lib/constants";

import { LaptopVisual } from "./LaptopVisual";
import { RealLaptopStage, RealLaptops } from "./RealLaptops";

const EXAMPLES = [
  "Gaming laptop under 3M with RTX 4060",
  "Student laptop, milioni 1",
  "Video editing, 32GB RAM, OLED",
  "ThinkPad i7 16GB for office",
  "Coding laptop, light, 1TB",
];

/** Free Unsplash photo: friends excited around a laptop. */
const HERO_BG =
  "https://images.unsplash.com/photo-1531545514256-b1400bc00f31?w=2000&q=80&fit=crop";

const BUDGET_MIN = 500_000;
const BUDGET_MAX = 5_000_000;
const ease = [0.16, 1, 0.3, 1] as const;

const tsh = (n: number) => `TSh ${Math.round(n).toLocaleString("en-TZ")}`;
const shortTsh = (n: number) => {
  const a = Math.abs(n);
  const s =
    a >= 1_000_000
      ? `${(a / 1_000_000).toFixed(a % 1_000_000 ? 2 : 0).replace(/\.?0+$/, "")}M`
      : `${Math.round(a / 1000)}k`;
  return `${n < 0 ? "−" : "+"}${s}`;
};

type Props = {
  prices: BuilderPrices;
  initialConfig: BuildConfig;
  initialLocked?: ConfigKey[];
  initialBudget?: number | null;
  initialNotes?: string[];
  initialPrompt?: string;
};

export function LaptopBuilder({
  prices,
  initialConfig,
  initialLocked = [],
  initialBudget = null,
  initialNotes = [],
  initialPrompt = "",
}: Props) {
  const reduce = useReducedMotion();
  const [config, setConfig] = useState<BuildConfig>(initialConfig);
  const [locked, setLocked] = useState<ConfigKey[]>(initialLocked);
  const [budget, setBudget] = useState<number | null>(initialBudget);
  const [notes, setNotes] = useState<string[]>(initialNotes);
  const [notesKey, setNotesKey] = useState(0);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://www.quantumrazer.com");

  const info = useMemo(() => describe(config, prices), [config, prices]);
  const realMatches = useMemo(
    () => matchRealLaptops(config, prices, budget),
    [config, prices, budget],
  );
  const [realPick, setRealPick] = useState(0);
  const realIds = realMatches.map((m) => m.laptop.id).join(",");
  useEffect(() => setRealPick(0), [realIds]);
  const shownReal = realMatches[Math.min(realPick, realMatches.length - 1)];
  const refurbPrice = priceOf({ ...config, condition: "refurb" }, prices);
  const newPrice = priceOf({ ...config, condition: "new" }, prices);
  const query = configToQuery(config, budget ?? undefined);
  const shareUrl = `${origin}/build?${query}`;

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  // Keep the address bar in step so the build can be shared or reopened.
  useEffect(() => {
    window.history.replaceState(null, "", `/build?${query}`);
  }, [query]);

  const showNotes = (list: string[]) => {
    setNotes(list);
    setNotesKey((k) => k + 1);
  };

  const lockedValues = (keys: ConfigKey[], c: BuildConfig) =>
    Object.fromEntries(keys.map((k) => [k, c[k]])) as Partial<BuildConfig>;

  /** Rebuild from the purpose preset, keeping must-haves, and fit the budget. */
  const refit = (
    b: number,
    c: BuildConfig = config,
    keys: ConfigKey[] = locked,
  ) => {
    const start = {
      ...defaultConfig(c.purpose),
      brand: c.brand,
      condition: c.condition,
      color: c.color,
      ...lockedValues(keys, c),
    };
    const fit = fitToBudget(start, b, new Set(keys), prices);
    setConfig(fit.config);
    return fit;
  };

  const runPrompt = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setPrompt(t);
    const parsed = parseRequest(t);
    const result = buildFromRequest(parsed, prices);
    setConfig(result.config);
    setLocked(result.locked);
    setBudget(result.budget ?? null);
    const extra = !parsed.laptopIntent
      ? [
          "That sounds like an accessory. Here is a laptop anyway, or search the shop for it.",
        ]
      : result.locked.length === 0 && !result.budget && !parsed.purpose
        ? ["Tip: add what it's for and a budget, e.g. “editing, under 2.5M”."]
        : [];
    showNotes([...result.notes, ...extra]);
  };

  const choosePart = (group: PartGroup, id: string) => {
    if (config[group] === id) return;
    const { config: next, changes } = normalize(
      { ...config, [group]: id },
      new Set<ConfigKey>([group]),
    );
    const moved = (Object.keys(next) as ConfigKey[]).filter(
      (k) => k !== group && next[k] !== config[k],
    );
    setLocked((prev) =>
      Array.from(new Set([...prev.filter((k) => !moved.includes(k)), group])),
    );
    setConfig(next);
    showNotes(changes);
  };

  const choosePurpose = (p: Purpose) => {
    const base: BuildConfig = {
      ...defaultConfig(p),
      brand: config.brand,
      condition: config.condition,
      color: config.color,
    };
    setLocked([]);
    if (budget) {
      const fit = fitToBudget(base, budget, new Set(), prices);
      setConfig(fit.config);
      showNotes(fit.notes);
    } else {
      setConfig(base);
      showNotes([]);
    }
  };

  const overBy = budget ? info.price - budget : 0;
  const waHref = whatsappLink(whatsappOrderText(config, info, shareUrl));

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the link is still in the address bar */
    }
  };

  return (
    <div className="bg-white pb-28 lg:pb-16">
      {/* Prompt */}
      <section className="relative overflow-hidden px-6 pb-14 pt-14 text-white md:px-[var(--content-padding)] md:pb-20 md:pt-20">
        {/* Background photo: people around a laptop, slowly zooming out */}
        <motion.div
          aria-hidden
          className="absolute inset-0"
          initial={{ scale: reduce ? 1 : 1.12 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease }}
        >
          <Image
            src={HERO_BG}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[65%_30%] md:object-[center_35%]"
          />
        </motion.div>
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0.15) 80%), linear-gradient(180deg, rgba(0,0,0,0.25) 0%, transparent 40%, rgba(0,0,0,0.45) 100%)",
          }}
        />
        <div className="relative mx-auto max-w-content text-center md:text-left">
          <div className="max-w-[48rem]">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease }}
              className="text-[13px] font-medium uppercase tracking-[0.18em] text-[#fff]/75"
            >
              Laptop builder
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease, delay: 0.05 }}
              className="mt-3 text-[36px] font-black leading-[1.03] [text-shadow:0_2px_24px_rgba(0,0,0,0.35)] md:text-[58px]"
            >
              Describe it. We build it.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-3 text-[15px] text-[#fff]/85 md:text-[17px]"
            >
              Type any laptop, any specs, any budget. Then play with the parts
              until it&apos;s yours.
            </motion.p>
            <motion.form
              initial={{ opacity: 0, y: 20, scaleX: 0.7 }}
              animate={{ opacity: 1, y: 0, scaleX: 1 }}
              transition={{ duration: 0.7, ease, delay: 0.15 }}
              onSubmit={(e) => {
                e.preventDefault();
                runPrompt(prompt);
              }}
              className="mt-8 flex items-center gap-2 rounded-pill bg-white py-1.5 pl-5 pr-1.5 text-black shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
            >
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. gaming laptop under 3M, RTX 4060, 1TB"
                aria-label="Describe the laptop you want"
                enterKeyHint="go"
                className="h-12 min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-grey-500"
              />
              <button
                type="submit"
                className="h-12 shrink-0 rounded-pill bg-black px-5 text-[15px] font-medium text-white transition-opacity hover:opacity-80"
              >
                Build it
              </button>
            </motion.form>
            <div className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => runPrompt(ex)}
                  className="min-h-[36px] rounded-pill border border-[#fff]/30 bg-[#fff]/10 px-3.5 text-[13px] text-white backdrop-blur-sm transition-colors hover:border-[#fff] hover:bg-[#fff]/20"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-content gap-10 px-6 pt-12 md:px-[var(--content-padding)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
        {/* Machine */}
        <div className="lg:sticky lg:top-[calc(var(--nav-height)+16px)] lg:self-start">
          <div className="relative overflow-hidden rounded-[24px] bg-[#f4f5f7] px-5 pb-6 pt-8 text-black md:px-8">
            <PurposeGlow purpose={config.purpose} />
            <div className="relative">
              {shownReal ? (
                <RealLaptopStage match={shownReal} />
              ) : (
                <LaptopVisual config={config} />
              )}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={info.name}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease }}
                  className="mt-4"
                >
                  <h2 className="text-[26px] font-black leading-tight md:text-[32px]">
                    {info.name}
                  </h2>
                </motion.div>
              </AnimatePresence>
              <p className="mt-1 text-[14px] text-grey-500">{info.summary}</p>

              <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[12px] uppercase tracking-[0.12em] text-grey-500">
                    Estimated price
                  </p>
                  <p className="text-[34px] font-black leading-none md:text-[40px]">
                    <AnimatedNumber value={info.price} format={tsh} />
                  </p>
                  <p className="mt-1.5 text-[13px] text-grey-500">
                    {config.condition === "new"
                      ? `Refurbished: ${tsh(refurbPrice)}`
                      : `Brand new: ${tsh(newPrice)}`}{" "}
                    · Free delivery
                  </p>
                </div>
                <div className="flex gap-4 text-right text-[13px] text-grey-500">
                  <div>
                    <p className="text-[20px] font-bold text-black">
                      ≈{info.batteryHours}h
                    </p>
                    battery
                  </div>
                  <div>
                    <p className="text-[20px] font-bold text-black">
                      {info.weightKg.toFixed(1)}kg
                    </p>
                    weight
                  </div>
                </div>
              </div>

              {budget != null && (
                <div className="mt-4 rounded-xl bg-white px-4 py-3 text-[13px]">
                  {overBy > 0 ? (
                    <span>
                      <span className="text-[#c0392b]">
                        {tsh(overBy)} over your {tsh(budget)} budget.
                      </span>{" "}
                      <button
                        type="button"
                        className="underline"
                        onClick={() => showNotes(refit(budget).notes)}
                      >
                        Rebalance to budget
                      </button>
                    </span>
                  ) : (
                    <span className="text-[#1d7a46]">
                      {tsh(budget - info.price)} under your {tsh(budget)}{" "}
                      budget.
                    </span>
                  )}
                </div>
              )}

              <div className="mt-5 space-y-2.5">
                <Score label="Gaming" value={info.scores.gaming} />
                <Score label="Editing & design" value={info.scores.creative} />
                <Score label="Study & office" value={info.scores.everyday} />
                <Score label="Easy to carry" value={info.scores.portability} />
              </div>

              {info.goodFor.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {info.goodFor.map((g) => (
                    <span
                      key={g}
                      className="rounded-pill border border-grey-200 bg-white px-3 py-1 text-[12px] text-black"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}
              <p className="mt-4 text-[13px] text-grey-500">
                Similar to: {info.similarTo}
              </p>

              <div className="mt-6 hidden gap-3 lg:flex">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-pill bg-[#25D366] text-[15px] font-semibold text-black transition-opacity hover:opacity-90"
                >
                  <WhatsAppIcon /> Order on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={copyLink}
                  className="h-12 rounded-pill border border-grey-300 bg-white px-5 text-[14px] text-black transition-colors hover:border-black"
                >
                  {copied ? "Link copied" : "Share build"}
                </button>
              </div>
              <p className="mt-3 text-[12px] text-grey-500">
                Prices are estimates. We confirm the exact model, price and
                delivery time on WhatsApp.
              </p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="text-black">
          <RealLaptops
            matches={realMatches}
            pick={realPick}
            onPick={setRealPick}
            shareUrl={shareUrl}
            onUse={(next, name) => {
              setConfig({
                ...next,
                purpose: config.purpose,
                color: config.color,
              });
              setLocked(["cpu", "gpu", "ram", "ssd", "size", "display"]);
              showNotes([`Parts set to match the ${name}.`]);
            }}
          />
          <div aria-live="polite">
            <AnimatePresence mode="wait">
              {notes.length > 0 && (
                <motion.ul
                  key={notesKey}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mb-6 space-y-1.5 rounded-2xl bg-[#fff7e0] px-4 py-3 text-[14px] text-[#5c4300]"
                >
                  {notes.map((n) => (
                    <li key={n} className="flex gap-2">
                      <span aria-hidden>✦</span>
                      <span>{n}</span>
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>

          <Group title="What's it for?">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PURPOSES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choosePurpose(p.id)}
                  className={`rounded-2xl border px-3.5 py-3 text-left transition-colors ${
                    config.purpose === p.id
                      ? "border-black bg-black text-white"
                      : "border-grey-200 hover:border-black"
                  }`}
                >
                  <span className="block text-[15px] font-semibold">
                    {p.label}
                  </span>
                  <span
                    className={`block text-[12px] ${config.purpose === p.id ? "text-[#fff]/70" : "text-grey-500"}`}
                  >
                    {p.blurb}
                  </span>
                </button>
              ))}
            </div>
          </Group>

          <Group
            title="Budget"
            aside={budget != null ? tsh(budget) : "No limit"}
          >
            <input
              type="range"
              min={BUDGET_MIN}
              max={BUDGET_MAX}
              step={50_000}
              value={Math.min(budget ?? BUDGET_MAX, BUDGET_MAX)}
              onChange={(e) => {
                const b = Number(e.target.value);
                setBudget(b);
                const fit = refit(b);
                showNotes(
                  fit.overBudget
                    ? [
                        `The lowest we can build${locked.length ? " with your must-haves" : ""} is ${tsh(priceOf(fit.config, prices))}.`,
                      ]
                    : fit.notes,
                );
              }}
              aria-label="Budget"
              className="w-full accent-black"
            />
            <div className="mt-1 flex justify-between text-[12px] text-grey-500">
              <span>{tsh(BUDGET_MIN)}</span>
              {budget != null ? (
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    setBudget(null);
                    showNotes([]);
                  }}
                >
                  Remove budget
                </button>
              ) : (
                <span>Slide to let us fit the best parts</span>
              )}
              <span>{tsh(BUDGET_MAX)}</span>
            </div>
          </Group>

          {PART_GROUPS.map(({ group, title, options }) => (
            <Group
              key={group}
              title={title}
              aside={locked.includes(group) ? "Your pick" : undefined}
            >
              <div className="flex flex-wrap gap-2">
                {options.map((o) => {
                  const active = config[group] === o.id;
                  const trial = normalize(
                    { ...config, [group]: o.id },
                    new Set<ConfigKey>([group]),
                  ).config;
                  const swaps = (Object.keys(trial) as ConfigKey[]).some(
                    (k) => k !== group && trial[k] !== config[k],
                  );
                  const factor =
                    ((prices.brands[config.brand] ?? 100) / 100) *
                    (config.condition === "refurb"
                      ? prices.refurbPercent / 100
                      : 1);
                  const delta =
                    Math.round(
                      (((prices.parts[`${group}:${o.id}`] ?? 0) -
                        (prices.parts[`${group}:${config[group]}`] ?? 0)) *
                        factor) /
                        10_000,
                    ) * 10_000;
                  return (
                    <motion.button
                      key={o.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => choosePart(group, o.id)}
                      className={`min-h-[52px] rounded-2xl border px-3.5 py-2 text-left transition-colors ${
                        active
                          ? "border-black bg-black text-white"
                          : "border-grey-200 bg-white hover:border-black"
                      }`}
                    >
                      <span className="block text-[14px] font-semibold leading-tight">
                        {o.label}
                      </span>
                      <span
                        className={`block text-[12px] ${active ? "text-[#fff]/70" : "text-grey-500"}`}
                      >
                        {active
                          ? (o.hint ?? "Selected")
                          : `${delta === 0 ? "Same price" : shortTsh(delta)}${swaps ? " · adjusts parts" : ""}`}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </Group>
          ))}

          <Group title="Brand">
            <div className="flex flex-wrap gap-2">
              {BRANDS.map((b) => (
                <Chip
                  key={b.id}
                  active={config.brand === b.id}
                  onClick={() => {
                    setConfig({ ...config, brand: b.id });
                    setLocked((prev) =>
                      Array.from(new Set([...prev, "brand" as ConfigKey])),
                    );
                  }}
                >
                  {b.label}
                </Chip>
              ))}
            </div>
          </Group>

          <Group title="Condition">
            <div className="grid grid-cols-2 gap-2">
              {(["new", "refurb"] as const).map((cond) => (
                <button
                  key={cond}
                  type="button"
                  onClick={() => {
                    setConfig({ ...config, condition: cond });
                    setLocked((prev) =>
                      Array.from(new Set([...prev, "condition" as ConfigKey])),
                    );
                  }}
                  className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
                    config.condition === cond
                      ? "border-black bg-black text-white"
                      : "border-grey-200 hover:border-black"
                  }`}
                >
                  <span className="block text-[15px] font-semibold">
                    {cond === "new" ? "Brand new" : "Refurbished"}
                  </span>
                  <span
                    className={`block text-[12px] ${config.condition === cond ? "text-[#fff]/70" : "text-grey-500"}`}
                  >
                    {cond === "new"
                      ? tsh(newPrice)
                      : `Grade A · ${tsh(refurbPrice)}`}
                  </span>
                </button>
              ))}
            </div>
          </Group>

          <Group
            title="Colour"
            aside={COLORS.find((c) => c.id === config.color)?.label}
          >
            <div className="flex gap-3">
              {COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  onClick={() => setConfig({ ...config, color: c.id })}
                  className={`h-11 w-11 rounded-full border-2 transition-transform ${
                    config.color === c.id
                      ? "scale-110 border-black"
                      : "border-grey-200"
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${c.deck}, ${c.body})`,
                  }}
                />
              ))}
            </div>
          </Group>

          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[14px]">
            <button
              type="button"
              className="underline"
              onClick={() => {
                setConfig({
                  ...defaultConfig(config.purpose),
                  color: config.color,
                });
                setLocked([]);
                setBudget(null);
                showNotes([]);
              }}
            >
              Start over
            </button>
            <Link href="/products" className="underline">
              Shop ready-made products
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile order bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-grey-200 bg-white px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] text-grey-500">{info.name}</p>
          <p className="text-[18px] font-black leading-tight text-black">
            <AnimatedNumber value={info.price} format={tsh} />
          </p>
        </div>
        <button
          type="button"
          onClick={copyLink}
          className="h-11 rounded-pill border border-grey-200 px-4 text-[13px]"
        >
          {copied ? "Copied" : "Share"}
        </button>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 items-center gap-2 rounded-pill bg-[#25D366] px-4 text-[14px] font-semibold text-black"
        >
          <WhatsAppIcon /> Order
        </a>
      </div>
    </div>
  );
}

function Group({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-grey-200 py-6 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-[17px] font-bold">{title}</h3>
        {aside && <span className="text-[13px] text-grey-500">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[42px] rounded-pill border px-4 text-[14px] transition-colors ${
        active
          ? "border-black bg-black text-white"
          : "border-grey-200 hover:border-black"
      }`}
    >
      {children}
    </button>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="grid grid-cols-[120px_1fr_32px] items-center gap-3 text-[13px] md:grid-cols-[140px_1fr_32px]">
      <span className="text-grey-500">{label}</span>
      <div className="h-2 overflow-hidden rounded-full bg-[#e2e4e8]">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#7b2dff] via-[#00d1ff] to-[#2dff8a]"
          initial={false}
          animate={{ width: `${Math.max(4, value)}%` }}
          transition={{ duration: 0.6, ease }}
        />
      </div>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}

function AnimatedNumber({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const controls = animate(from.current, value, {
      duration: 0.6,
      ease,
      onUpdate: (v) => setShown(v),
    });
    from.current = value;
    return () => controls.stop();
  }, [value]);
  return <>{format(Math.round(shown / 1000) * 1000)}</>;
}

const GLOW: Record<Purpose, string> = {
  gaming:
    "radial-gradient(60% 50% at 50% 40%, rgba(255,45,149,0.14), transparent 70%)",
  creator:
    "radial-gradient(60% 50% at 50% 40%, rgba(255,140,90,0.16), transparent 70%)",
  coding:
    "radial-gradient(60% 50% at 50% 40%, rgba(121,192,255,0.2), transparent 70%)",
  business:
    "radial-gradient(60% 50% at 50% 40%, rgba(46,160,90,0.14), transparent 70%)",
  student:
    "radial-gradient(60% 50% at 50% 40%, rgba(59,91,219,0.14), transparent 70%)",
};

function PurposeGlow({ purpose }: { purpose: Purpose }) {
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={purpose}
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: GLOW[purpose] }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.8 }}
      />
    </AnimatePresence>
  );
}

function WhatsAppIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
    </svg>
  );
}
