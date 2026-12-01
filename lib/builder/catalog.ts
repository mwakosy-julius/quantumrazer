/**
 * Laptop builder: the parts a customer can choose and their default prices.
 * Prices are whole Tanzanian shillings and can be changed in /admin/builder.
 * This file has no server imports, so the browser can use it too.
 */

export type Purpose = "student" | "business" | "coding" | "creator" | "gaming";
export type PartGroup = "size" | "cpu" | "gpu" | "ram" | "ssd" | "display";
export type BrandId = "any" | "lenovo" | "hp" | "dell" | "asus" | "acer" | "msi" | "apple";
export type Condition = "new" | "refurb";
export type ColorId = "black" | "silver" | "blue";

export type BuildConfig = {
  purpose: Purpose;
  size: string;
  cpu: string;
  gpu: string;
  ram: string;
  ssd: string;
  display: string;
  brand: BrandId;
  condition: Condition;
  color: ColorId;
};

export type ConfigKey = keyof BuildConfig;

export type PartOption = {
  id: string;
  label: string;
  /** Short form for summaries, e.g. "RTX 4060". */
  short: string;
  hint?: string;
  /** Default price in TSh (the part's share of the laptop price). */
  price: number;
};

export type SizeOption = PartOption & { inches: number; weightKg: number };
export type CpuOption = PartOption & { tier: 1 | 2 | 3 | 4 };
export type GpuOption = PartOption & {
  /** Rough graphics power, 0 = integrated. */
  power: number;
  vramGb: number;
  minInches: number;
  minCpuTier: 1 | 2 | 3 | 4;
  minRamGb: number;
};
export type RamOption = PartOption & { gb: number };
export type SsdOption = PartOption & { gb: number };
export type DisplayOption = PartOption & {
  refreshHz: number;
  quality: 0 | 1 | 2 | 3;
  oled: boolean;
  /** Sizes this panel comes in. Empty = every size. */
  inches: number[];
};

export const PURPOSES: { id: Purpose; label: string; blurb: string }[] = [
  { id: "student", label: "Student", blurb: "Notes, research, Zoom, long battery" },
  { id: "business", label: "Office", blurb: "Excel, email, light and reliable" },
  { id: "coding", label: "Coding", blurb: "Many tabs, IDEs, Docker, data" },
  { id: "creator", label: "Creator", blurb: "Photo and video editing, design" },
  { id: "gaming", label: "Gaming", blurb: "High FPS, RTX graphics, RGB" },
];

export const SIZES: SizeOption[] = [
  { id: "13.3", label: '13.3"', short: '13.3"', hint: "Ultra-portable", inches: 13.3, weightKg: 1.2, price: 600_000 },
  { id: "14", label: '14"', short: '14"', hint: "Easy to carry", inches: 14, weightKg: 1.45, price: 550_000 },
  { id: "15.6", label: '15.6"', short: '15.6"', hint: "Most popular", inches: 15.6, weightKg: 1.8, price: 500_000 },
  { id: "16", label: '16"', short: '16"', hint: "Roomy, cooler", inches: 16, weightKg: 2.05, price: 650_000 },
  { id: "17.3", label: '17.3"', short: '17.3"', hint: "Desktop replacement", inches: 17.3, weightKg: 2.6, price: 800_000 },
];

export const CPUS: CpuOption[] = [
  { id: "entry", label: "Core i3 / Ryzen 3", short: "Core i3", hint: "Basics", tier: 1, price: 200_000 },
  { id: "mid", label: "Core i5 / Ryzen 5", short: "Core i5", hint: "Everyday fast", tier: 2, price: 450_000 },
  { id: "high", label: "Core i7 / Ryzen 7", short: "Core i7", hint: "Heavy work", tier: 3, price: 800_000 },
  { id: "top", label: "Core Ultra 9 / Ryzen 9", short: "Core Ultra 9", hint: "Maximum", tier: 4, price: 1_400_000 },
];

export const GPUS: GpuOption[] = [
  { id: "igpu", label: "Integrated graphics", short: "Integrated", hint: "Best battery", power: 0, vramGb: 0, minInches: 0, minCpuTier: 1, minRamGb: 8, price: 0 },
  { id: "rtx3050", label: "RTX 3050 6GB", short: "RTX 3050", hint: "Entry gaming", power: 1, vramGb: 6, minInches: 14, minCpuTier: 2, minRamGb: 8, price: 450_000 },
  { id: "rtx4050", label: "RTX 4050 6GB", short: "RTX 4050", hint: "1080p gaming", power: 2, vramGb: 6, minInches: 14, minCpuTier: 2, minRamGb: 16, price: 700_000 },
  { id: "rtx4060", label: "RTX 4060 8GB", short: "RTX 4060", hint: "Sweet spot", power: 3, vramGb: 8, minInches: 14, minCpuTier: 2, minRamGb: 16, price: 950_000 },
  { id: "rtx5060", label: "RTX 5060 8GB", short: "RTX 5060", hint: "Newest mid", power: 3.8, vramGb: 8, minInches: 14, minCpuTier: 2, minRamGb: 16, price: 1_250_000 },
  { id: "rtx5070ti", label: "RTX 5070 Ti 12GB", short: "RTX 5070 Ti", hint: "1440p ultra", power: 5, vramGb: 12, minInches: 16, minCpuTier: 3, minRamGb: 16, price: 2_300_000 },
  { id: "rtx5080", label: "RTX 5080 16GB", short: "RTX 5080", hint: "Flagship", power: 5.8, vramGb: 16, minInches: 16, minCpuTier: 3, minRamGb: 32, price: 3_600_000 },
];

export const RAMS: RamOption[] = [
  { id: "8", label: "8 GB", short: "8GB RAM", gb: 8, price: 0 },
  { id: "16", label: "16 GB", short: "16GB RAM", gb: 16, price: 120_000 },
  { id: "32", label: "32 GB", short: "32GB RAM", gb: 32, price: 350_000 },
  { id: "64", label: "64 GB", short: "64GB RAM", gb: 64, price: 800_000 },
];

export const SSDS: SsdOption[] = [
  { id: "256", label: "256 GB", short: "256GB SSD", gb: 256, price: 0 },
  { id: "512", label: "512 GB", short: "512GB SSD", gb: 512, price: 70_000 },
  { id: "1024", label: "1 TB", short: "1TB SSD", gb: 1024, price: 180_000 },
  { id: "2048", label: "2 TB", short: "2TB SSD", gb: 2048, price: 450_000 },
];

export const DISPLAYS: DisplayOption[] = [
  { id: "fhd", label: "Full HD 60Hz", short: "FHD", hint: "Sharp and simple", refreshHz: 60, quality: 0, oled: false, inches: [], price: 0 },
  { id: "fhd144", label: "Full HD 144Hz", short: "FHD 144Hz", hint: "Smooth motion", refreshHz: 144, quality: 1, oled: false, inches: [14, 15.6, 16, 17.3], price: 120_000 },
  { id: "qhd165", label: "QHD+ 165Hz", short: "QHD+ 165Hz", hint: "Crisp and fast", refreshHz: 165, quality: 2, oled: false, inches: [14, 16, 17.3], price: 300_000 },
  { id: "oled", label: "2.8K OLED 120Hz", short: "OLED", hint: "Perfect colours", refreshHz: 120, quality: 3, oled: true, inches: [14, 16], price: 450_000 },
];

export const BRANDS: { id: BrandId; label: string; percent: number }[] = [
  { id: "any", label: "Best value", percent: 100 },
  { id: "lenovo", label: "Lenovo", percent: 100 },
  { id: "hp", label: "HP", percent: 102 },
  { id: "dell", label: "Dell", percent: 105 },
  { id: "asus", label: "ASUS", percent: 103 },
  { id: "acer", label: "Acer", percent: 97 },
  { id: "msi", label: "MSI", percent: 104 },
  { id: "apple", label: "Apple", percent: 125 },
];

export const COLORS: { id: ColorId; label: string; body: string; deck: string }[] = [
  { id: "black", label: "Shadow black", body: "#1c1c1f", deck: "#2a2a2e" },
  { id: "silver", label: "Arctic silver", body: "#c9cbd0", deck: "#dfe1e5" },
  { id: "blue", label: "Midnight blue", body: "#1d2b4a", deck: "#283a60" },
];

export const PART_GROUPS: { group: PartGroup; title: string; options: PartOption[] }[] = [
  { group: "cpu", title: "Processor", options: CPUS },
  { group: "gpu", title: "Graphics", options: GPUS },
  { group: "ram", title: "Memory", options: RAMS },
  { group: "ssd", title: "Storage", options: SSDS },
  { group: "size", title: "Screen size", options: SIZES },
  { group: "display", title: "Display", options: DISPLAYS },
];

/** Starting machine for each purpose, before budget and wishes are applied. */
export const PRESETS: Record<Purpose, Omit<BuildConfig, "purpose" | "brand" | "condition" | "color">> = {
  student: { size: "15.6", cpu: "mid", gpu: "igpu", ram: "8", ssd: "512", display: "fhd" },
  business: { size: "14", cpu: "mid", gpu: "igpu", ram: "16", ssd: "512", display: "fhd" },
  coding: { size: "14", cpu: "high", gpu: "igpu", ram: "16", ssd: "512", display: "fhd" },
  creator: { size: "16", cpu: "high", gpu: "rtx4060", ram: "32", ssd: "1024", display: "oled" },
  gaming: { size: "15.6", cpu: "mid", gpu: "rtx4060", ram: "16", ssd: "512", display: "fhd144" },
};

/** Which parts the budget should spend on first, per purpose (most important first). */
export const PRIORITY: Record<Purpose, PartGroup[]> = {
  student: ["cpu", "ram", "ssd", "display"],
  business: ["ram", "cpu", "ssd", "display"],
  coding: ["ram", "cpu", "ssd", "display"],
  creator: ["cpu", "ram", "gpu", "ssd", "display"],
  gaming: ["gpu", "cpu", "display", "ram", "ssd"],
};

/** Laptop lines that typically match a build, per purpose and brand. */
export const MODEL_HINTS: Record<"budgetGaming" | "highGaming" | "creator" | "everyday" | "business", Partial<Record<BrandId, string>>> = {
  budgetGaming: { lenovo: "Lenovo LOQ", hp: "HP Victus", dell: "Dell G15", asus: "ASUS TUF Gaming", acer: "Acer Nitro", msi: "MSI Cyborg / Katana" },
  highGaming: { lenovo: "Lenovo Legion Pro", hp: "HP OMEN", dell: "Alienware", asus: "ASUS ROG Strix", acer: "Acer Predator Helios", msi: "MSI Vector / Raider" },
  creator: { lenovo: "Lenovo Yoga Pro", hp: "HP OMEN Transcend", dell: "Dell XPS", asus: "ASUS ProArt / Zenbook", acer: "Acer Swift X", msi: "MSI Creator", apple: "MacBook Air / MacBook Pro" },
  everyday: { lenovo: "Lenovo IdeaPad", hp: "HP Pavilion / HP 15", dell: "Dell Inspiron", asus: "ASUS Vivobook", acer: "Acer Aspire", msi: "MSI Modern", apple: "MacBook Air" },
  business: { lenovo: "Lenovo ThinkPad", hp: "HP EliteBook / ProBook", dell: "Dell Latitude", asus: "ASUS ExpertBook", acer: "Acer TravelMate", msi: "MSI Prestige", apple: "MacBook Air" },
};

// ---------------------------------------------------------------------------
// Editable prices
// ---------------------------------------------------------------------------

export type BuilderPrices = {
  /** Price per part, keyed "group:id", e.g. "gpu:rtx4060". */
  parts: Record<string, number>;
  /** Brand price as a percent of "Best value", e.g. 105 = 5% more. */
  brands: Record<BrandId, number>;
  /** Refurbished price as a percent of new. */
  refurbPercent: number;
};

const GROUP_OPTIONS: Record<PartGroup, PartOption[]> = {
  size: SIZES,
  cpu: CPUS,
  gpu: GPUS,
  ram: RAMS,
  ssd: SSDS,
  display: DISPLAYS,
};

export function optionsFor(group: PartGroup): PartOption[] {
  return GROUP_OPTIONS[group];
}

export const DEFAULT_PRICES: BuilderPrices = {
  parts: Object.fromEntries(
    (Object.keys(GROUP_OPTIONS) as PartGroup[]).flatMap((g) =>
      GROUP_OPTIONS[g].map((o) => [`${g}:${o.id}`, o.price]),
    ),
  ),
  brands: Object.fromEntries(BRANDS.map((b) => [b.id, b.percent])) as Record<BrandId, number>,
  refurbPercent: 70,
};

/** Fill any missing or invalid entries from the defaults. */
export function mergePrices(saved: unknown): BuilderPrices {
  const out: BuilderPrices = {
    parts: { ...DEFAULT_PRICES.parts },
    brands: { ...DEFAULT_PRICES.brands },
    refurbPercent: DEFAULT_PRICES.refurbPercent,
  };
  if (!saved || typeof saved !== "object") return out;
  const s = saved as Partial<BuilderPrices>;
  const ok = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
  for (const key of Object.keys(out.parts)) {
    const v = s.parts?.[key];
    if (ok(v)) out.parts[key] = Math.round(v);
  }
  for (const key of Object.keys(out.brands) as BrandId[]) {
    const v = s.brands?.[key];
    if (ok(v) && v > 0) out.brands[key] = v;
  }
  if (ok(s.refurbPercent) && s.refurbPercent > 0 && s.refurbPercent <= 100) {
    out.refurbPercent = s.refurbPercent;
  }
  return out;
}
