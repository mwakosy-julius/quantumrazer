"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  getNextNarrative,
  NARRATIVES,
  NARRATIVE_ORDER,
  type NarrativeId,
  type NarrativeStat,
  type ReviewSummary,
} from "@/lib/narratives";
import { VIDEOS } from "@/lib/videos";

const heroSans =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Helvetica, Arial, sans-serif';

type Props = {
  narrativeId: NarrativeId;
  onNarrativeChange: (id: NarrativeId) => void;
  reviewSummary?: ReviewSummary | null;
  /** Slides to rotate through (only those with products in stock). */
  order?: NarrativeId[];
};

function useSaveData(): boolean {
  const [saveData, setSaveData] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    setSaveData(Boolean(nav.connection?.saveData));
  }, []);
  return saveData;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const fn = () => setReduced(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return reduced;
}

/** Counts from 0 up to `value` once, when the slide appears. */
function CountUp({ value, decimals = 0, animate }: { value: number; decimals?: number; animate: boolean }) {
  const [shown, setShown] = useState(animate ? 0 : value);

  useEffect(() => {
    if (!animate) {
      setShown(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      setShown(value * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, animate]);

  return <>{shown.toFixed(decimals)}</>;
}

export function VideoHero({ narrativeId, onNarrativeChange, reviewSummary, order = NARRATIVE_ORDER }: Props) {
  const saveData = useSaveData();
  const reducedMotion = usePrefersReducedMotion();
  const loadVideos = !saveData && !reducedMotion;
  const [hoverPause, setHoverPause] = useState(false);
  const videoRefs = useRef<Partial<Record<NarrativeId, HTMLVideoElement | null>>>({});
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearAdvance = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const scheduleAdvance = useCallback(() => {
    clearAdvance();
    if (hoverPause) return;
    intervalRef.current = setInterval(() => {
      onNarrativeChange(getNextNarrative(narrativeId, order));
    }, 8000);
  }, [clearAdvance, hoverPause, narrativeId, onNarrativeChange, order]);

  useEffect(() => {
    scheduleAdvance();
    return clearAdvance;
  }, [scheduleAdvance, clearAdvance]);

  useEffect(() => {
    order.forEach((nid) => {
      const el = videoRefs.current[nid];
      if (!el || !loadVideos) return;
      if (nid === narrativeId) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    });
  }, [narrativeId, loadVideos, order]);

  const activeIndex = order.indexOf(narrativeId);
  const narrative = NARRATIVES[narrativeId];

  // The reviews slide shows only real figures from customers' reviews.
  let stats: NarrativeStat[] | undefined = narrative.stats;
  if (narrativeId === "reviews" && reviewSummary && reviewSummary.count > 0) {
    stats = [
      { value: reviewSummary.average, decimals: 1, suffix: "★", label: "Average rating" },
      { value: reviewSummary.count, suffix: "", label: reviewSummary.count === 1 ? "Customer review" : "Customer reviews" },
    ];
  }

  return (
    <section
      className="relative flex w-full flex-col overflow-hidden bg-black"
      style={{
        height: "100svh",
        minHeight: "560px",
      }}
      onMouseEnter={() => setHoverPause(true)}
      onMouseLeave={() => setHoverPause(false)}
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={narrativeId}
          className="absolute inset-0 z-0 overflow-hidden"
          initial={{ opacity: 0, scale: reducedMotion ? 1 : 1.08 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 0.8, ease: "easeInOut" }, scale: { duration: 9, ease: "easeOut" } }}
          aria-hidden
        >
          <div
            className={`absolute inset-0 bg-cover bg-center ${narrative.heroLayout === "side" ? "md:hidden" : ""}`}
            style={{ backgroundImage: `url(${narrative.heroPoster})`, backgroundPosition: narrative.heroFocus }}
          />
          {narrative.heroLayout === "side" && (
            <>
              {/* Tall or square photos: blurred copy fills the screen, the photo sits whole on the right. */}
              <div
                className="absolute inset-0 hidden bg-cover bg-center md:block"
                style={{
                  backgroundImage: `url(${narrative.heroPoster})`,
                  filter: "blur(40px) brightness(0.45)",
                  transform: "scale(1.25)",
                }}
              />
              <div
                className="absolute bottom-0 right-0 top-0 hidden w-[56%] bg-cover md:block"
                style={{
                  backgroundImage: `url(${narrative.heroPoster})`,
                  backgroundPosition: narrative.heroFocus,
                  maskImage: "linear-gradient(to right, transparent 0%, #000 22%)",
                  WebkitMaskImage: "linear-gradient(to right, transparent 0%, #000 22%)",
                }}
              />
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {loadVideos &&
        order.map((nid) => {
          const n = NARRATIVES[nid];
          const isActive = nid === narrativeId;
          if (!n.heroVideo) return null;
          return (
            <video
              key={nid}
              ref={(el) => {
                videoRefs.current[nid] = el;
              }}
              className={`qr-hero-video absolute inset-0 z-[1] h-full w-full object-cover object-center transition-opacity duration-[800ms] ease-in-out ${
                isActive ? "opacity-100" : "opacity-0"
              }`}
              style={{ objectPosition: n.heroFocus }}
              src={n.heroVideo}
              poster={n.heroPoster}
              autoPlay={isActive}
              muted
              loop
              playsInline
              preload={isActive ? "auto" : "none"}
              aria-hidden
              onError={(e) => {
                const el = e.currentTarget;
                if (el.src && !el.src.includes("2278095")) {
                  el.src = VIDEOS.fallback;
                }
              }}
            />
          );
        })}

      <div
        className="pointer-events-none absolute bottom-0 left-0 right-0 z-[1] h-[65%]"
        style={{
          background:
            "linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.6) 40%, rgba(0,0,0,0.15) 70%, transparent 100%)",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-0 left-0 top-0 z-[1] hidden w-[55%] md:block"
        style={{
          background: "linear-gradient(to right, rgba(0,0,0,0.55) 0%, transparent 100%)",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-0 right-0 top-0 z-[1] h-[200px]"
        style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.2) 55%, transparent 100%)",
        }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background: "radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.3) 100%)",
        }}
        aria-hidden
      />

      <div
        className="relative z-10 mt-auto px-6 pb-[max(4.75rem,calc(env(safe-area-inset-bottom,0px)+3.5rem))] pt-4 md:pr-[clamp(24px,36vw,42%)]"
        style={{ paddingLeft: "clamp(20px, 5vw, 72px)", paddingRight: "clamp(20px, 5vw, 72px)" }}
      >
        <motion.div
          className="mb-3 inline-flex items-center gap-2"
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <span className="h-px w-6 bg-[#fff]/90" aria-hidden />
          <span
            className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#fff]/75 sm:text-[11px]"
            style={{ fontFamily: heroSans }}
          >
            {narrative.eyebrow}
          </span>
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={narrativeId}
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.15, delayChildren: 0.05 } },
              exit: { transition: { staggerChildren: 0.08, staggerDirection: -1 } },
            }}
            className="max-w-full"
          >
            <div className="overflow-hidden">
              <motion.h1
                className="text-[clamp(2.4rem,9vw,3.4rem)] font-black uppercase leading-[0.98] tracking-tight text-white sm:text-[clamp(3rem,5.6vw+0.5rem,6rem)]"
                style={{ fontFamily: heroSans }}
                variants={{
                  hidden: { y: "110%" },
                  show: {
                    y: 0,
                    transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1] },
                  },
                  exit: {
                    y: "-110%",
                    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
                  },
                }}
              >
                {narrative.headline[0]}
              </motion.h1>
            </div>
            <div className="overflow-hidden">
              <motion.h1
                className="text-[clamp(2.4rem,9vw,3.4rem)] font-black uppercase leading-[0.98] tracking-tight text-white sm:text-[clamp(3rem,5.6vw+0.5rem,6rem)]"
                style={{ fontFamily: heroSans }}
                variants={{
                  hidden: { y: "110%" },
                  show: {
                    y: 0,
                    transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.15 },
                  },
                  exit: {
                    y: "-110%",
                    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
                  },
                }}
              >
                {narrative.headline[1]}
              </motion.h1>
            </div>
            <div className="overflow-hidden">
              <motion.h1
                className="text-[clamp(2.4rem,9vw,3.4rem)] font-black uppercase leading-[0.98] tracking-tight text-white sm:text-[clamp(3rem,5.6vw+0.5rem,6rem)]"
                style={{ fontFamily: heroSans }}
                variants={{
                  hidden: { y: "110%" },
                  show: {
                    y: 0,
                    transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.3 },
                  },
                  exit: {
                    y: "-110%",
                    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
                  },
                }}
              >
                {narrative.headline[2]}
              </motion.h1>
            </div>
          </motion.div>
        </AnimatePresence>

        <motion.p
          key={`sub-${narrativeId}`}
          className="mt-3 max-w-[28rem] text-[13px] font-normal leading-[1.55] text-[#fff]/80 sm:text-[14px] sm:leading-relaxed"
          style={{ fontFamily: heroSans }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.5, ease: "easeOut" }}
        >
          {narrative.subheadline}
        </motion.p>

        {stats && (
          <motion.dl
            key={`stats-${narrativeId}`}
            className="mt-5 grid max-w-[30rem] grid-cols-3 gap-x-4 border-t border-[#fff]/20 pt-4 sm:gap-x-10"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.5, ease: "easeOut" }}
            style={{ fontFamily: heroSans }}
          >
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse justify-end">
                <dt className="mt-0.5 text-[10px] font-normal uppercase tracking-[0.08em] text-[#fff]/60 sm:text-[11px]">
                  {stat.label}
                </dt>
                <dd className="text-[22px] font-bold tabular-nums leading-none text-white sm:text-[28px]">
                  <CountUp value={stat.value} decimals={stat.decimals} animate={!reducedMotion} />
                  {stat.suffix}
                </dd>
              </div>
            ))}
          </motion.dl>
        )}

        <div className="mt-5 flex flex-row flex-wrap gap-2 sm:gap-3">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.95, duration: 0.5, ease: "easeOut" }}
          >
            <Link
              href={narrative.ctaPrimaryHref}
              className="inline-block whitespace-nowrap rounded-full bg-white px-6 py-2.5 text-[13px] font-semibold tracking-wide text-[#111] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#fff]/90 sm:px-7 sm:py-3 sm:text-sm"
              style={{ fontFamily: heroSans }}
            >
              {narrative.ctaPrimary}
            </Link>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.05, duration: 0.5, ease: "easeOut" }}
          >
            <Link
              href={narrative.ctaSecondaryHref}
              {...(narrative.ctaSecondaryHref.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="inline-block whitespace-nowrap rounded-full border border-[#fff]/35 bg-[#fff]/[0.08] px-6 py-2.5 text-[13px] font-medium text-white transition-all duration-200 ease-out hover:border-[#fff]/60 hover:bg-[#fff]/[0.15] sm:px-7 sm:py-3 sm:text-sm"
              style={{ fontFamily: heroSans }}
            >
              {narrative.ctaSecondary}
            </Link>
          </motion.div>
        </div>
      </div>

      <div
        className="absolute right-[clamp(16px,4vw,48px)] top-[76px] z-10 flex items-center gap-2 sm:bottom-[max(4.5rem,env(safe-area-inset-bottom,0px))] sm:top-auto"
        role="tablist"
        aria-label="Home themes"
      >
        <div className="flex gap-2">
          {order.map((id) => {
            const active = id === narrativeId;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`cursor-pointer rounded-full transition-all duration-300 ease-out ${
                  active ? "h-2 w-7 rounded bg-white" : "h-2 w-2 bg-[#fff]/30 hover:bg-[#fff]/60"
                }`}
                onClick={() => onNarrativeChange(id)}
              />
            );
          })}
        </div>
        <span
          className="ml-1 text-[10px] font-normal uppercase tracking-[0.1em] text-[#fff]/45"
          style={{ fontFamily: heroSans }}
        >
          {String(activeIndex + 1).padStart(2, "0")}/{String(order.length).padStart(2, "0")}
        </span>
      </div>

      <button
        type="button"
        aria-label="Scroll down"
        onClick={(e) =>
          (e.currentTarget.closest("section")?.nextElementSibling as HTMLElement | null)?.scrollIntoView({
            behavior: reducedMotion ? "auto" : "smooth",
            block: "start",
          })
        }
        className="absolute bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] left-1/2 z-10 flex min-h-[44px] -translate-x-1/2 cursor-pointer flex-col items-center gap-1.5 px-4 sm:bottom-3"
      >
        <span
          className="animate-scroll-line block h-10 w-px overflow-hidden bg-[#fff]/30"
          style={{ animation: reducedMotion ? "none" : undefined }}
          aria-hidden
        >
          <span className="block h-full w-full bg-[#fff]/80" />
        </span>
        <span
          className="text-[9px] font-normal uppercase tracking-[0.14em] text-[#fff]/60 sm:text-[10px]"
          style={{ fontFamily: heroSans }}
        >
          Scroll
        </span>
      </button>
    </section>
  );
}
