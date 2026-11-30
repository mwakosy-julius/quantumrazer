"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import type { BuildConfig } from "@/lib/builder/catalog";
import { colorOf, displayOf, gpuOf, sizeOf } from "@/lib/builder/engine";

/**
 * A laptop drawn in SVG that reacts to the build: it grows with the screen
 * size, changes colour, shows what the purpose looks like on screen, gets an
 * RGB underglow with stronger graphics, and OLED makes the picture pop.
 */
export function LaptopVisual({ config }: { config: BuildConfig }) {
  const reduce = useReducedMotion();
  const size = sizeOf(config);
  const gpu = gpuOf(config);
  const display = displayOf(config);
  const color = colorOf(config);
  const scale = 0.7 + ((size.inches - 13.3) / (17.3 - 13.3)) * 0.3;
  const rgb = gpu.power >= 3;
  const light = config.color === "silver";
  const spring = { type: "spring" as const, stiffness: 140, damping: 18 };

  return (
    <svg
      viewBox="0 0 480 320"
      className="h-auto w-full"
      role="img"
      aria-label={`${size.label} laptop in ${color.label}`}
    >
      <defs>
        <clipPath id="qr-screen">
          <rect x="52" y="22" width="376" height="226" rx="4" />
        </clipPath>
        <linearGradient id="qr-gloss" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="qr-rgb" x1="0" x2="1">
          <stop offset="0" stopColor="#ff2d95" />
          <stop offset="0.33" stopColor="#7b2dff" />
          <stop offset="0.66" stopColor="#00d1ff" />
          <stop offset="1" stopColor="#2dff8a" />
        </linearGradient>
        <filter id="qr-blur" x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>

      <motion.g
        initial={false}
        animate={{ scale }}
        transition={reduce ? { duration: 0 } : spring}
        style={{ transformOrigin: "240px 300px" }}
      >
        {/* RGB underglow */}
        <AnimatePresence>
          {rgb && (
            <motion.ellipse
              key="glow"
              cx="240"
              cy="298"
              rx="200"
              ry="14"
              fill="url(#qr-rgb)"
              filter="url(#qr-blur)"
              initial={{ opacity: 0 }}
              animate={{ opacity: reduce ? 0.7 : [0.5, 0.95, 0.5] }}
              exit={{ opacity: 0 }}
              transition={reduce ? { duration: 0.3 } : { duration: 2.4, repeat: Infinity }}
            />
          )}
        </AnimatePresence>

        {/* Lid */}
        <motion.rect
          x="40"
          y="10"
          width="400"
          height="252"
          rx="14"
          initial={false}
          animate={{ fill: color.body }}
          transition={{ duration: 0.5 }}
        />
        <rect x="52" y="22" width="376" height="226" rx="4" fill="#000" />
        <circle cx="240" cy="16" r="2.2" fill={light ? "#8b8e95" : "#3a3a40"} />

        <g
          clipPath="url(#qr-screen)"
          style={{
            filter: display.oled ? "saturate(1.4) contrast(1.12)" : display.quality === 0 ? "saturate(0.85)" : undefined,
            transition: "filter 0.5s",
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.g
              key={config.purpose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
            >
              <Screen config={config} reduce={Boolean(reduce)} />
            </motion.g>
          </AnimatePresence>
          <rect x="52" y="22" width="376" height="226" fill="url(#qr-gloss)" pointerEvents="none" />
        </g>

        <text
          x="240"
          y="257"
          textAnchor="middle"
          fontSize="6"
          letterSpacing="2"
          fill={light ? "#55585f" : "#8b8e95"}
          fontFamily="Helvetica, Arial, sans-serif"
        >
          QUANTUM RAZER
        </text>

        {/* Base */}
        <motion.path
          d="M8 262 H472 L460 288 Q458 292 452 292 H28 Q22 292 20 288 Z"
          initial={false}
          animate={{ fill: color.deck }}
          transition={{ duration: 0.5 }}
        />
        <rect x="200" y="262" width="80" height="5" rx="2.5" fill={light ? "#b3b6bc" : "#141416"} />
        {rgb && <rect x="40" y="289" width="400" height="2" rx="1" fill="url(#qr-rgb)" opacity="0.9" />}
      </motion.g>
    </svg>
  );
}

function Screen({ config, reduce }: { config: BuildConfig; reduce: boolean }) {
  const display = displayOf(config);
  const gpu = gpuOf(config);
  const loop = (duration: number) => (reduce ? { duration: 0 } : { duration, repeat: Infinity, ease: "linear" as const });

  switch (config.purpose) {
    case "gaming": {
      const fps = Math.min(display.refreshHz, Math.round(35 + gpu.power * 30));
      const speed = 72 / display.refreshHz;
      return (
        <g>
          <defs>
            <linearGradient id="qr-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0b0221" />
              <stop offset="1" stopColor="#3b0a57" />
            </linearGradient>
            <linearGradient id="qr-sun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffd319" />
              <stop offset="1" stopColor="#ff2975" />
            </linearGradient>
          </defs>
          <rect x="52" y="22" width="376" height="226" fill="url(#qr-sky)" />
          <circle cx="240" cy="128" r="46" fill="url(#qr-sun)" />
          <path d="M52 150 L120 110 L170 140 L220 100 L280 145 L330 105 L428 150 Z" fill="#1a0533" />
          <rect x="52" y="150" width="376" height="98" fill="#12002a" />
          {[-180, -120, -60, 0, 60, 120, 180].map((dx) => (
            <line key={dx} x1={240 + dx * 0.25} y1="150" x2={240 + dx * 1.6} y2="248" stroke="#ff2d95" strokeWidth="1" opacity="0.8" />
          ))}
          <motion.g animate={{ y: [0, 16] }} transition={loop(speed)}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <line key={i} x1="52" x2="428" y1={150 + i * i * 2.6 + i * 2} y2={150 + i * i * 2.6 + i * 2} stroke="#ff2d95" strokeWidth="1" opacity="0.7" />
            ))}
          </motion.g>
          <rect x="60" y="30" width="62" height="16" rx="3" fill="#000" opacity="0.55" />
          <text x="66" y="42" fontSize="10" fill="#2dff8a" fontFamily="monospace">{fps} FPS</text>
        </g>
      );
    }
    case "creator":
      return (
        <g>
          <rect x="52" y="22" width="376" height="226" fill="#1b1b1e" />
          <defs>
            <linearGradient id="qr-photo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ff9a5a" />
              <stop offset="0.6" stopColor="#ff5e7e" />
              <stop offset="1" stopColor="#4b2b7f" />
            </linearGradient>
          </defs>
          <rect x="120" y="32" width="240" height="120" rx="3" fill="url(#qr-photo)" />
          <path d="M120 152 L180 112 L230 140 L290 100 L360 152 Z" fill="#2a1747" opacity="0.9" />
          <circle cx="300" cy="66" r="14" fill="#ffe0a3" opacity="0.9" />
          {[
            { y: 166, c: "#7b61ff", w: [[60, 90], [160, 120], [290, 80]] },
            { y: 186, c: "#20c997", w: [[60, 150], [220, 110]] },
            { y: 206, c: "#ffb020", w: [[60, 60], [130, 200]] },
            { y: 226, c: "#ff4d6d", w: [[60, 300]] },
          ].map((track) =>
            track.w.map(([x, w]) => (
              <rect key={`${track.y}-${x}`} x={x} y={track.y} width={w} height="14" rx="3" fill={track.c} opacity="0.85" />
            )),
          )}
          <motion.line y1="160" y2="244" stroke="#fff" strokeWidth="1.5" animate={{ x1: [70, 400], x2: [70, 400] }} transition={loop(5)} />
        </g>
      );
    case "coding":
      return (
        <g>
          <rect x="52" y="22" width="376" height="226" fill="#0d1117" />
          <rect x="52" y="22" width="90" height="226" fill="#161b22" />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={`f${i}`} x="62" y={36 + i * 18} width={40 + ((i * 17) % 35)} height="6" rx="3" fill="#30363d" />
          ))}
          {Array.from({ length: 11 }, (_, i) => {
            const colors = ["#ff7b72", "#79c0ff", "#d2a8ff", "#7ee787", "#ffa657"];
            const indent = [0, 12, 24, 24, 12, 0, 12, 24, 36, 24, 0][i];
            return (
              <g key={`l${i}`}>
                <text x="152" y={42 + i * 18} fontSize="8" fill="#484f58" fontFamily="monospace">{i + 1}</text>
                <rect x={172 + indent} y={36 + i * 18} width={30 + ((i * 29) % 70)} height="7" rx="3" fill={colors[i % 5]} opacity="0.85" />
                <rect x={208 + indent + ((i * 29) % 70)} y={36 + i * 18} width={20 + ((i * 13) % 60)} height="7" rx="3" fill="#8b949e" opacity="0.6" />
              </g>
            );
          })}
          <motion.rect x="200" y="234" width="6" height="10" fill="#79c0ff" animate={{ opacity: [1, 0, 1] }} transition={loop(1.1)} />
        </g>
      );
    case "business":
      return (
        <g>
          <rect x="52" y="22" width="376" height="226" fill="#fff" />
          <rect x="52" y="22" width="376" height="20" fill="#1d6f42" />
          {Array.from({ length: 9 }, (_, r) => (
            <line key={`r${r}`} x1="52" x2="250" y1={58 + r * 20} y2={58 + r * 20} stroke="#e3e6ea" />
          ))}
          {[100, 150, 200].map((x) => (
            <line key={`c${x}`} y1="42" y2="248" x1={x} x2={x} stroke="#e3e6ea" />
          ))}
          {Array.from({ length: 8 }, (_, r) => (
            <rect key={`v${r}`} x="160" y={64 + r * 20} width={20 + ((r * 11) % 26)} height="6" rx="2" fill="#9aa1ab" />
          ))}
          {[60, 110, 80, 150, 125, 170].map((h, i) => (
            <motion.rect
              key={`b${i}`}
              x={270 + i * 24}
              width="16"
              rx="2"
              fill={i === 5 ? "#1d6f42" : "#7fb69a"}
              initial={false}
              animate={reduce ? { y: 230 - h * 0.9, height: h * 0.9 } : { y: [230, 230 - h * 0.9], height: [0, h * 0.9] }}
              transition={{ duration: 0.9, delay: i * 0.08 }}
            />
          ))}
        </g>
      );
    default:
      return (
        <g>
          <rect x="52" y="22" width="376" height="226" fill="#eef1f5" />
          <rect x="72" y="34" width="210" height="204" rx="4" fill="#fff" />
          <rect x="88" y="50" width="120" height="10" rx="3" fill="#1f2937" />
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x="88" y={72 + i * 15} width={160 - ((i * 23) % 60)} height="6" rx="3" fill="#cbd2db" />
          ))}
          {[0, 1].map((i) => (
            <g key={i}>
              <rect x="298" y={34 + i * 104} width="114" height="96" rx="6" fill={i ? "#3b5bdb" : "#f08c00"} opacity="0.9" />
              <circle cx="355" cy={74 + i * 104} r="18" fill="#fff" opacity="0.85" />
              <rect x="337" y={96 + i * 104} width="36" height="14" rx="7" fill="#fff" opacity="0.85" />
            </g>
          ))}
          <motion.rect x="88" y="222" width="2" height="10" fill="#1f2937" animate={{ opacity: [1, 0, 1] }} transition={loop(1.1)} />
        </g>
      );
  }
}
