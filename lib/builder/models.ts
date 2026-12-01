/**
 * Real laptops the builder can point to. Each entry is one common
 * configuration of a model sold in 2025–2026 (new) or a popular ex-UK
 * business laptop (refurbished). Specs vary by shop and batch, so the site
 * always says the exact spec and price are confirmed on WhatsApp.
 *
 * To add a model: copy an entry, set its specs, and (optionally) put a
 * photo in /public/laptops and set `photo`.
 */

import type { BrandId, BuildConfig, BuilderPrices, Condition, ConfigKey, Purpose } from "./catalog";
import { GPUS, RAMS, SIZES, SSDS } from "./catalog";
import { describe, normalize, priceOf } from "./engine";

export type RealLaptop = {
  id: string;
  name: string;
  brand: BrandId;
  /** What it's best for; the first is its main use. */
  purposes: Purpose[];
  condition: Condition;
  cpu: string;
  /** 1 = Core i3 class … 4 = Core Ultra 9 / Ryzen 9 class. */
  cpuTier: 1 | 2 | 3 | 4;
  gpu: string;
  /** Graphics power on the builder's scale (0 = integrated, RTX 4060 = 3, RTX 5080 = 5.8). */
  gpuPower: number;
  ramGb: number;
  ssdGb: number;
  inches: number;
  screen: string;
  /** Builder display tier this screen is closest to. */
  display: "fhd" | "fhd144" | "qhd165" | "oled";
  /** Photo in /public/laptops; without one the builder draws the laptop. */
  photo?: string;
  /** Price adjustment versus the parts estimate, in percent (MacBooks cost more). */
  pricePercent?: number;
};

const P = (file: string) => `/laptops/${file}.webp`;

export const REAL_LAPTOPS: RealLaptop[] = [
  // ── Gaming ────────────────────────────────────────────────────────────
  { id: "loq15-5060", name: "Lenovo LOQ 15 (2025)", brand: "lenovo", purposes: ["gaming", "creator"], condition: "new",
    cpu: "Intel Core i7-13650HX", cpuTier: 3, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 16, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144", photo: P("lenovo-loq-15") },
  { id: "loq15-4050", name: "Lenovo LOQ 15", brand: "lenovo", purposes: ["gaming"], condition: "new",
    cpu: "AMD Ryzen 5 7535HS", cpuTier: 2, gpu: "RTX 4050 6GB", gpuPower: 2, ramGb: 16, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144", photo: P("lenovo-loq-15") },
  { id: "loq15-3050", name: "Lenovo LOQ 15", brand: "lenovo", purposes: ["gaming", "student"], condition: "new",
    cpu: "AMD Ryzen 5 7535HS", cpuTier: 2, gpu: "RTX 3050 6GB", gpuPower: 1, ramGb: 8, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144", photo: P("lenovo-loq-15") },
  { id: "victus15-5060", name: "HP Victus 15 (2025)", brand: "hp", purposes: ["gaming"], condition: "new",
    cpu: "Intel Core i7-13620H", cpuTier: 3, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 16, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144" },
  { id: "victus15-3050", name: "HP Victus 15", brand: "hp", purposes: ["gaming", "student"], condition: "new",
    cpu: "Intel Core i5-13420H", cpuTier: 2, gpu: "RTX 3050 6GB", gpuPower: 1, ramGb: 8, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144" },
  { id: "nitro-v15-4050", name: "Acer Nitro V 15", brand: "acer", purposes: ["gaming"], condition: "new",
    cpu: "Intel Core i5-13420H", cpuTier: 2, gpu: "RTX 4050 6GB", gpuPower: 2, ramGb: 16, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144", photo: P("acer-nitro-v-15") },
  { id: "nitro-v16-5060", name: "Acer Nitro V 16 AI", brand: "acer", purposes: ["gaming", "creator"], condition: "new",
    cpu: "AMD Ryzen AI 7 350", cpuTier: 3, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 16, ssdGb: 1024,
    inches: 16, screen: '16" WUXGA 180Hz', display: "fhd144", photo: P("acer-nitro-v-16") },
  { id: "tuf-a15-4060", name: "ASUS TUF Gaming A15", brand: "asus", purposes: ["gaming"], condition: "new",
    cpu: "AMD Ryzen 7 7735HS", cpuTier: 3, gpu: "RTX 4060 8GB", gpuPower: 3, ramGb: 16, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144", photo: P("asus-tuf-a15") },
  { id: "tuf-a14-5060", name: "ASUS TUF Gaming A14 (2025)", brand: "asus", purposes: ["gaming", "creator"], condition: "new",
    cpu: "AMD Ryzen 7 260", cpuTier: 3, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 16, ssdGb: 1024,
    inches: 14, screen: '14" 2.5K 165Hz', display: "qhd165" },
  { id: "zephyrus-g14-5060", name: "ASUS ROG Zephyrus G14 (2025)", brand: "asus", purposes: ["gaming", "creator"], condition: "new",
    cpu: "AMD Ryzen 9 270", cpuTier: 4, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 16, ssdGb: 1024,
    inches: 14, screen: '14" 3K OLED 120Hz', display: "oled", photo: P("asus-zephyrus-g14") },
  { id: "katana15-5060", name: "MSI Katana 15 HX", brand: "msi", purposes: ["gaming"], condition: "new",
    cpu: "Intel Core i7-14650HX", cpuTier: 3, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 16, ssdGb: 1024,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144", photo: P("msi-katana-15") },
  { id: "gf63-4050", name: "MSI Thin GF63", brand: "msi", purposes: ["gaming", "student"], condition: "new",
    cpu: "Intel Core i5-12450H", cpuTier: 2, gpu: "RTX 4050 6GB", gpuPower: 2, ramGb: 16, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 144Hz', display: "fhd144" },
  { id: "legion5-5060", name: "Lenovo Legion 5 (2025)", brand: "lenovo", purposes: ["gaming", "creator"], condition: "new",
    cpu: "Intel Core i7-14700HX", cpuTier: 3, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 32, ssdGb: 1024,
    inches: 15.1, screen: '15.1" 2.5K OLED 165Hz', display: "oled", photo: P("lenovo-legion") },
  { id: "legion-pro5-5070ti", name: "Lenovo Legion Pro 5 (2025)", brand: "lenovo", purposes: ["gaming", "creator"], condition: "new",
    cpu: "Intel Core Ultra 9 275HX", cpuTier: 4, gpu: "RTX 5070 Ti 12GB", gpuPower: 5, ramGb: 32, ssdGb: 1024,
    inches: 16, screen: '16" 2.5K OLED 240Hz', display: "oled", photo: P("lenovo-legion") },
  { id: "strix-g16-5070ti", name: "ASUS ROG Strix G16 (2025)", brand: "asus", purposes: ["gaming"], condition: "new",
    cpu: "Intel Core Ultra 9 275HX", cpuTier: 4, gpu: "RTX 5070 Ti 12GB", gpuPower: 5, ramGb: 32, ssdGb: 1024,
    inches: 16, screen: '16" 2.5K 240Hz', display: "qhd165", photo: P("asus-rog-strix-g16") },
  { id: "legion-pro7-5080", name: "Lenovo Legion Pro 7i (2025)", brand: "lenovo", purposes: ["gaming", "creator"], condition: "new",
    cpu: "Intel Core Ultra 9 275HX", cpuTier: 4, gpu: "RTX 5080 16GB", gpuPower: 5.8, ramGb: 32, ssdGb: 2048,
    inches: 16, screen: '16" 2.5K OLED 240Hz', display: "oled", photo: P("lenovo-legion") },
  { id: "omen16-5060", name: "HP OMEN 16 (2025)", brand: "hp", purposes: ["gaming", "creator"], condition: "new",
    cpu: "AMD Ryzen AI 7 350", cpuTier: 3, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 16, ssdGb: 1024,
    inches: 16, screen: '16" 165Hz', display: "qhd165" },

  // ── Everyday and students ──────────────────────────────────────────────
  { id: "v15-g4-i3", name: "Lenovo V15 G4", brand: "lenovo", purposes: ["student", "business"], condition: "new",
    cpu: "Intel Core i3-1315U", cpuTier: 1, gpu: "Intel UHD Graphics", gpuPower: 0, ramGb: 8, ssdGb: 256,
    inches: 15.6, screen: '15.6" FHD', display: "fhd", photo: P("lenovo-v15") },
  { id: "hp15-i3", name: "HP 15", brand: "hp", purposes: ["student"], condition: "new",
    cpu: "Intel Core i3-1315U", cpuTier: 1, gpu: "Intel UHD Graphics", gpuPower: 0, ramGb: 8, ssdGb: 256,
    inches: 15.6, screen: '15.6" FHD', display: "fhd", photo: P("hp-15") },
  { id: "ideapad-slim3-15", name: "Lenovo IdeaPad Slim 3 15", brand: "lenovo", purposes: ["student", "coding"], condition: "new",
    cpu: "Intel Core i5-12450H", cpuTier: 2, gpu: "Intel UHD Graphics", gpuPower: 0, ramGb: 8, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD', display: "fhd", photo: P("lenovo-ideapad-slim-3") },
  { id: "hp-250-g10", name: "HP 250 G10", brand: "hp", purposes: ["student", "business"], condition: "new",
    cpu: "Intel Core i5-1335U", cpuTier: 2, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 8, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD', display: "fhd", photo: P("hp-250-g10") },
  { id: "inspiron15-3530", name: "Dell Inspiron 15 3530", brand: "dell", purposes: ["student", "business"], condition: "new",
    cpu: "Intel Core i5-1335U", cpuTier: 2, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 8, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD 120Hz', display: "fhd", photo: P("dell-inspiron-15") },
  { id: "vivobook15", name: "ASUS Vivobook 15", brand: "asus", purposes: ["student"], condition: "new",
    cpu: "Intel Core i5-1335U", cpuTier: 2, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 8, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD', display: "fhd", photo: P("asus-vivobook-15") },
  { id: "aspire3", name: "Acer Aspire 3", brand: "acer", purposes: ["student"], condition: "new",
    cpu: "Intel Core i5-1235U", cpuTier: 2, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 8, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD', display: "fhd", photo: P("acer-aspire-3") },
  { id: "ideapad-slim5-14", name: "Lenovo IdeaPad Slim 5 14", brand: "lenovo", purposes: ["student", "coding"], condition: "new",
    cpu: "Intel Core Ultra 5 125H", cpuTier: 2, gpu: "Intel Arc Graphics", gpuPower: 0, ramGb: 16, ssdGb: 512,
    inches: 14, screen: '14" WUXGA OLED', display: "oled", photo: P("lenovo-ideapad-slim-5") },
  { id: "zenbook14-oled", name: "ASUS Zenbook 14 OLED", brand: "asus", purposes: ["coding", "student", "creator"], condition: "new",
    cpu: "Intel Core Ultra 7 155H", cpuTier: 3, gpu: "Intel Arc Graphics", gpuPower: 0, ramGb: 16, ssdGb: 1024,
    inches: 14, screen: '14" 3K OLED 120Hz', display: "oled", photo: P("asus-zenbook-14-oled") },
  { id: "macbook-air-13-m5", name: 'Apple MacBook Air 13" (M5)', brand: "apple", purposes: ["student", "coding", "creator"], condition: "new",
    cpu: "Apple M5 (10-core CPU)", cpuTier: 3, gpu: "8-core GPU", gpuPower: 0, ramGb: 16, ssdGb: 512,
    inches: 13.6, screen: '13.6" Liquid Retina', display: "qhd165", pricePercent: 125 },
  { id: "macbook-air-15-m5", name: 'Apple MacBook Air 15" (M5)', brand: "apple", purposes: ["student", "coding", "creator"], condition: "new",
    cpu: "Apple M5 (10-core CPU)", cpuTier: 3, gpu: "10-core GPU", gpuPower: 0, ramGb: 16, ssdGb: 512,
    inches: 15.3, screen: '15.3" Liquid Retina', display: "qhd165", pricePercent: 125 },

  // ── Office and business ───────────────────────────────────────────────
  { id: "thinkpad-e14-g5", name: "Lenovo ThinkPad E14 Gen 5", brand: "lenovo", purposes: ["business", "coding"], condition: "new",
    cpu: "Intel Core i5-1335U", cpuTier: 2, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 16, ssdGb: 512,
    inches: 14, screen: '14" WUXGA', display: "fhd" },
  { id: "elitebook-840-g10", name: "HP EliteBook 840 G10", brand: "hp", purposes: ["business", "coding"], condition: "new",
    cpu: "Intel Core i7-1355U", cpuTier: 3, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 16, ssdGb: 512,
    inches: 14, screen: '14" WUXGA', display: "fhd", photo: P("hp-elitebook-840-g10") },
  { id: "probook-450-g10", name: "HP ProBook 450 G10", brand: "hp", purposes: ["business", "student"], condition: "new",
    cpu: "Intel Core i5-1335U", cpuTier: 2, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 8, ssdGb: 512,
    inches: 15.6, screen: '15.6" FHD', display: "fhd", photo: P("hp-probook-450") },
  { id: "latitude-5440", name: "Dell Latitude 5440", brand: "dell", purposes: ["business"], condition: "new",
    cpu: "Intel Core i5-1335U", cpuTier: 2, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 16, ssdGb: 512,
    inches: 14, screen: '14" FHD', display: "fhd" },

  // ── Creators ──────────────────────────────────────────────────────────
  { id: "yoga-pro9-16", name: "Lenovo Yoga Pro 9 16 (2025)", brand: "lenovo", purposes: ["creator"], condition: "new",
    cpu: "Intel Core Ultra 9 285H", cpuTier: 4, gpu: "RTX 5060 8GB", gpuPower: 3.8, ramGb: 32, ssdGb: 1024,
    inches: 16, screen: '16" 3.2K 120Hz', display: "oled" },
  { id: "vivobook-pro15-oled", name: "ASUS Vivobook Pro 15 OLED", brand: "asus", purposes: ["creator", "student"], condition: "new",
    cpu: "Intel Core i7-13700H", cpuTier: 3, gpu: "RTX 4050 6GB", gpuPower: 2, ramGb: 16, ssdGb: 512,
    inches: 15.6, screen: '15.6" 2.8K OLED 120Hz', display: "oled", photo: P("asus-vivobook-pro-15") },
  { id: "xps14-4050", name: "Dell XPS 14", brand: "dell", purposes: ["creator", "coding"], condition: "new",
    cpu: "Intel Core Ultra 7 155H", cpuTier: 3, gpu: "RTX 4050 6GB", gpuPower: 2, ramGb: 16, ssdGb: 512,
    inches: 14.5, screen: '14.5" FHD+ 120Hz', display: "fhd144" },

  // ── Refurbished (ex-UK, Grade A) ───────────────────────────────────────
  { id: "elitebook-840-g6-ref", name: "HP EliteBook 840 G6", brand: "hp", purposes: ["student", "business"], condition: "refurb",
    cpu: "Intel Core i5-8365U", cpuTier: 1, gpu: "Intel UHD Graphics", gpuPower: 0, ramGb: 8, ssdGb: 256,
    inches: 14, screen: '14" FHD', display: "fhd" },
  { id: "thinkpad-t480-ref", name: "Lenovo ThinkPad T480", brand: "lenovo", purposes: ["student", "business"], condition: "refurb",
    cpu: "Intel Core i5-8350U", cpuTier: 1, gpu: "Intel UHD Graphics", gpuPower: 0, ramGb: 8, ssdGb: 256,
    inches: 14, screen: '14" FHD', display: "fhd", photo: P("lenovo-thinkpad-t480") },
  { id: "latitude-7490-ref", name: "Dell Latitude 7490", brand: "dell", purposes: ["business", "coding"], condition: "refurb",
    cpu: "Intel Core i7-8650U", cpuTier: 2, gpu: "Intel UHD Graphics", gpuPower: 0, ramGb: 16, ssdGb: 512,
    inches: 14, screen: '14" FHD', display: "fhd" },
  { id: "elitebook-840-g8-ref", name: "HP EliteBook 840 G8", brand: "hp", purposes: ["business", "student", "coding"], condition: "refurb",
    cpu: "Intel Core i5-1145G7", cpuTier: 2, gpu: "Intel Iris Xe", gpuPower: 0, ramGb: 16, ssdGb: 256,
    inches: 14, screen: '14" FHD', display: "fhd" },
];

// ---------------------------------------------------------------------------

const CPU_IDS = { 1: "entry", 2: "mid", 3: "high", 4: "top" } as const;

/** The builder configuration closest to a real laptop (used for its price and "use these specs"). */
export function configOf(m: RealLaptop): BuildConfig {
  const size = SIZES.reduce((a, b) => (Math.abs(b.inches - m.inches) < Math.abs(a.inches - m.inches) ? b : a));
  const gpu =
    m.gpuPower === 0
      ? GPUS[0]
      : GPUS.slice(1).reduce((a, b) => (Math.abs(b.power - m.gpuPower) < Math.abs(a.power - m.gpuPower) ? b : a));
  const ram = RAMS.find((r) => r.gb >= m.ramGb) ?? RAMS[RAMS.length - 1];
  const ssd = SSDS.find((s) => s.gb >= m.ssdGb) ?? SSDS[SSDS.length - 1];
  const raw: BuildConfig = {
    purpose: m.purposes[0],
    size: size.id,
    cpu: CPU_IDS[m.cpuTier],
    gpu: gpu.id,
    ram: ram.id,
    ssd: ssd.id,
    display: m.display,
    brand: m.brand,
    condition: m.condition,
    color: "black",
  };
  return normalize(raw, new Set<ConfigKey>(["gpu", "cpu", "ram", "ssd", "display", "brand"])).config;
}

export function realPrice(m: RealLaptop, prices: BuilderPrices): number {
  const base = priceOf(configOf(m), prices);
  return Math.round((base * (m.pricePercent ?? 100)) / 100 / 10_000) * 10_000;
}

export function realSummary(m: RealLaptop): string {
  const storage = m.ssdGb >= 1024 ? `${m.ssdGb / 1024}TB` : `${m.ssdGb}GB`;
  return [m.cpu, m.gpu, `${m.ramGb}GB RAM`, `${storage} SSD`, m.screen].join(" · ");
}

const log2 = (n: number) => Math.log(n) / Math.LN2;

/** How far a real laptop is from a build: lower is closer. */
function distance(m: RealLaptop, c: BuildConfig, price: number, budget?: number | null): number {
  const gpu = GPUS.find((g) => g.id === c.gpu) ?? GPUS[0];
  const cpuTier = { entry: 1, mid: 2, high: 3, top: 4 }[c.cpu as "entry"] ?? 2;
  const ram = RAMS.find((r) => r.id === c.ram)?.gb ?? 16;
  const ssd = SSDS.find((s) => s.id === c.ssd)?.gb ?? 512;
  const size = SIZES.find((s) => s.id === c.size)?.inches ?? 15.6;
  const quality = { fhd: 0, fhd144: 1, qhd165: 2, oled: 3 }[c.display as "fhd"] ?? 0;
  const mQuality = { fhd: 0, fhd144: 1, qhd165: 2, oled: 3 }[m.display];

  let d = 0;
  d += Math.abs(m.gpuPower - gpu.power) * 3;
  if ((m.gpuPower === 0) !== (gpu.power === 0)) d += 3;
  d += Math.abs(m.cpuTier - cpuTier) * 1.5;
  d += Math.abs(log2(m.ramGb / ram));
  d += Math.abs(log2(m.ssdGb / ssd)) * 0.6;
  d += Math.abs(m.inches - size) * 0.5;
  d += Math.abs(mQuality - quality) * 0.4;
  if (!m.purposes.includes(c.purpose)) d += 1;
  else if (m.purposes[0] === c.purpose) d -= 0.3;
  if (c.condition === "new" && m.condition === "refurb") d += budget ? 2 : 8;
  if (c.condition === "refurb" && m.condition === "new") d += 0.6;
  if (budget && price > budget) d += (price / budget - 1) * 6;
  return d;
}

export type RealMatch = {
  laptop: RealLaptop;
  price: number;
  /** Plain-language differences from the customer's build. */
  differences: string[];
};

function differences(m: RealLaptop, c: BuildConfig): string[] {
  const out: string[] = [];
  const gpu = GPUS.find((g) => g.id === c.gpu) ?? GPUS[0];
  const ram = RAMS.find((r) => r.id === c.ram)?.gb ?? 16;
  const ssd = SSDS.find((s) => s.id === c.ssd)?.gb ?? 512;
  const size = SIZES.find((s) => s.id === c.size)?.inches ?? 15.6;
  if (Math.abs(m.gpuPower - gpu.power) >= 0.5) out.push(`${m.gpu} (you picked ${gpu.short})`);
  if (m.ramGb !== ram) out.push(`${m.ramGb}GB RAM (you picked ${ram}GB)`);
  if (m.ssdGb !== ssd) {
    const f = (g: number) => (g >= 1024 ? `${g / 1024}TB` : `${g}GB`);
    out.push(`${f(m.ssdGb)} storage (you picked ${f(ssd)})`);
  }
  if (Math.abs(m.inches - size) >= 0.8) out.push(`${m.inches}" screen (you picked ${size}")`);
  return out.slice(0, 3);
}

/**
 * The real laptops closest to a build. A chosen brand only shows that brand.
 */
export function matchRealLaptops(
  c: BuildConfig,
  prices: BuilderPrices,
  budget?: number | null,
  count = 3,
): RealMatch[] {
  let pool = REAL_LAPTOPS.filter((m) => c.brand === "any" || m.brand === c.brand);
  // New builds only get refurbished laptops when a tight budget calls for it.
  if (c.condition === "new" && !budget) pool = pool.filter((m) => m.condition === "new");
  if (pool.length === 0) pool = REAL_LAPTOPS.filter((m) => m.condition === "new");
  return pool
    .map((m) => {
      const price = realPrice(m, prices);
      return { m, price, d: distance(m, c, price, budget) };
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, count)
    .map(({ m, price }) => ({ laptop: m, price, differences: differences(m, c) }));
}

export function realOrderText(m: RealLaptop, price: number, link: string): string {
  return [
    "Hello Quantum Razer, I'm interested in this laptop from your website:",
    "",
    `*${m.name}*${m.condition === "refurb" ? " (refurbished, Grade A)" : ""}`,
    `• ${m.cpu}`,
    `• ${m.gpu}`,
    `• ${m.ramGb}GB RAM · ${m.ssdGb >= 1024 ? `${m.ssdGb / 1024}TB` : `${m.ssdGb}GB`} SSD`,
    `• ${m.screen}`,
    "",
    `Estimated price: TSh ${price.toLocaleString("en-TZ")}`,
    "",
    "Is it available? What is the final price?",
    link,
  ].join("\n");
}

/** Short scores for a real laptop, reusing the builder's scoring. */
export function realInfo(m: RealLaptop, prices: BuilderPrices) {
  return describe(configOf(m), prices);
}
