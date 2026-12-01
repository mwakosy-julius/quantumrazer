/**
 * Laptop builder engine: reads a free-text request, turns it into a machine,
 * keeps the parts compatible, fits a budget, prices it and describes it.
 * Pure functions with no server imports, so it runs in the browser too.
 */

import {
  BRANDS,
  COLORS,
  CPUS,
  DISPLAYS,
  GPUS,
  MODEL_HINTS,
  PRESETS,
  PRIORITY,
  PURPOSES,
  RAMS,
  SIZES,
  SSDS,
  optionsFor,
  type BrandId,
  type BuildConfig,
  type BuilderPrices,
  type ColorId,
  type ConfigKey,
  type PartGroup,
  type Purpose,
} from "./catalog";

/** Rough rate used only when a customer types a budget in dollars. */
export const USD_TO_TZS = 2_500;

const FIT_GROUPS: PartGroup[] = ["cpu", "gpu", "ram", "ssd", "display"];

/** Upper limits the budget may upgrade to, per purpose (explicit wishes can go past these). */
const CAPS: Record<Purpose, Partial<Record<PartGroup, string>>> = {
  student: { ram: "16", ssd: "1024", cpu: "high", display: "oled", gpu: "igpu" },
  business: { ram: "32", ssd: "1024", cpu: "high", display: "oled", gpu: "igpu" },
  coding: { ram: "32", ssd: "2048", cpu: "top", display: "qhd165", gpu: "rtx4060" },
  creator: {},
  gaming: { ram: "32", ssd: "2048", display: "qhd165" },
};

// ---------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------

export const sizeOf = (c: BuildConfig) => SIZES.find((o) => o.id === c.size) ?? SIZES[2];
export const cpuOf = (c: BuildConfig) => CPUS.find((o) => o.id === c.cpu) ?? CPUS[1];
export const gpuOf = (c: BuildConfig) => GPUS.find((o) => o.id === c.gpu) ?? GPUS[0];
export const ramOf = (c: BuildConfig) => RAMS.find((o) => o.id === c.ram) ?? RAMS[1];
export const ssdOf = (c: BuildConfig) => SSDS.find((o) => o.id === c.ssd) ?? SSDS[1];
export const displayOf = (c: BuildConfig) => DISPLAYS.find((o) => o.id === c.display) ?? DISPLAYS[0];
export const colorOf = (c: BuildConfig) => COLORS.find((o) => o.id === c.color) ?? COLORS[0];
export const brandLabel = (id: BrandId) => BRANDS.find((b) => b.id === id)?.label ?? "Best value";
export const purposeLabel = (p: Purpose) => PURPOSES.find((x) => x.id === p)?.label ?? p;

function indexIn(group: PartGroup, id: string): number {
  return optionsFor(group).findIndex((o) => o.id === id);
}

export function defaultConfig(purpose: Purpose = "student"): BuildConfig {
  return { purpose, ...PRESETS[purpose], brand: "any", condition: "new", color: "black" };
}

/** Accepts only known ids; anything else falls back to the purpose preset. */
export function sanitizeConfig(input: Partial<Record<string, string>>): BuildConfig {
  const purpose = (PURPOSES.some((p) => p.id === input.purpose) ? input.purpose : "student") as Purpose;
  const base = defaultConfig(purpose);
  const pick = (group: PartGroup, v?: string) =>
    v && optionsFor(group).some((o) => o.id === v) ? v : base[group];
  return {
    purpose,
    size: pick("size", input.size),
    cpu: pick("cpu", input.cpu),
    gpu: pick("gpu", input.gpu),
    ram: pick("ram", input.ram),
    ssd: pick("ssd", input.ssd),
    display: pick("display", input.display),
    brand: (BRANDS.some((b) => b.id === input.brand) ? input.brand : "any") as BrandId,
    condition: input.condition === "refurb" ? "refurb" : "new",
    color: (COLORS.some((c) => c.id === input.color) ? input.color : "black") as ColorId,
  };
}

// ---------------------------------------------------------------------------
// Price
// ---------------------------------------------------------------------------

export function priceOf(c: BuildConfig, prices: BuilderPrices): number {
  const groups: PartGroup[] = ["size", "cpu", "gpu", "ram", "ssd", "display"];
  const parts = groups.reduce((sum, g) => sum + (prices.parts[`${g}:${c[g]}`] ?? 0), 0);
  const brand = (prices.brands[c.brand] ?? 100) / 100;
  const condition = c.condition === "refurb" ? prices.refurbPercent / 100 : 1;
  return Math.round((parts * brand * condition) / 10_000) * 10_000;
}

// ---------------------------------------------------------------------------
// Compatibility
// ---------------------------------------------------------------------------

/**
 * Makes the parts work together (e.g. an RTX 5080 needs a 16" body, a Core i7
 * and 32GB). Keys in `prefer` are what the customer just chose, so the other
 * parts move to fit them. Returns plain-language notes for each change.
 */
export function normalize(
  input: BuildConfig,
  prefer: Set<ConfigKey> = new Set(),
): { config: BuildConfig; changes: string[] } {
  const c = { ...input };
  const changes: string[] = [];
  const keepGpu = (other: ConfigKey) => !(prefer.has(other) && !prefer.has("gpu"));

  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    const gpu = gpuOf(c);
    const size = sizeOf(c);
    const cpu = cpuOf(c);
    const ram = ramOf(c);
    const display = displayOf(c);

    if (size.inches < gpu.minInches) {
      if (keepGpu("size")) {
        const next = SIZES.find((s) => s.inches >= gpu.minInches && s.inches >= size.inches) ?? SIZES[SIZES.length - 1];
        c.size = next.id;
        changes.push(`Screen grown to ${next.label}: the ${gpu.short} needs a bigger body to stay cool.`);
      } else {
        const next = [...GPUS].reverse().find((g) => g.minInches <= size.inches && g.power <= gpu.power) ?? GPUS[0];
        c.gpu = next.id;
        changes.push(`Graphics set to ${next.short} so it fits a ${size.label} body.`);
      }
      changed = true;
    } else if (cpu.tier < gpu.minCpuTier) {
      if (keepGpu("cpu")) {
        const next = CPUS.find((x) => x.tier >= gpu.minCpuTier) ?? CPUS[CPUS.length - 1];
        c.cpu = next.id;
        changes.push(`Processor raised to ${next.short} to keep up with the ${gpu.short}.`);
      } else {
        const next = [...GPUS].reverse().find((g) => g.minCpuTier <= cpu.tier && g.power <= gpu.power) ?? GPUS[0];
        c.gpu = next.id;
        changes.push(`Graphics set to ${next.short} to match the ${cpu.short}.`);
      }
      changed = true;
    } else if (ram.gb < gpu.minRamGb) {
      if (keepGpu("ram")) {
        const next = RAMS.find((r) => r.gb >= gpu.minRamGb) ?? RAMS[RAMS.length - 1];
        c.ram = next.id;
        changes.push(`Memory raised to ${next.label}: the ${gpu.short} needs it.`);
      } else {
        const next = [...GPUS].reverse().find((g) => g.minRamGb <= ram.gb && g.power <= gpu.power) ?? GPUS[0];
        c.gpu = next.id;
        changes.push(`Graphics set to ${next.short} to match ${ram.label} of memory.`);
      }
      changed = true;
    } else if (c.brand === "apple" && gpu.power > 0) {
      if (prefer.has("gpu") && !prefer.has("brand")) {
        c.brand = "any";
        changes.push(`Brand set to Best value: MacBooks don't come with ${gpu.short} graphics.`);
      } else {
        c.gpu = "igpu";
        changes.push("Graphics set to integrated: MacBooks use Apple's own graphics.");
      }
      changed = true;
    } else if (display.inches.length && !display.inches.includes(size.inches)) {
      const sizeWins = prefer.has("size") && !prefer.has("display");
      if (sizeWins) {
        const next =
          [...DISPLAYS]
            .reverse()
            .find((d) => d.quality <= display.quality && (!d.inches.length || d.inches.includes(size.inches))) ??
          DISPLAYS[0];
        c.display = next.id;
        changes.push(`Display set to ${next.label}, the best panel made in ${size.label}.`);
      } else {
        const fits = SIZES.filter((s) => display.inches.includes(s.inches) && s.inches >= gpu.minInches);
        const next = fits.sort((a, b) => Math.abs(a.inches - size.inches) - Math.abs(b.inches - size.inches))[0];
        if (next) {
          c.size = next.id;
          changes.push(`Screen set to ${next.label}: ${display.label} panels come in that size.`);
        } else {
          c.display = "fhd";
          changes.push("Display set to Full HD to fit this body.");
        }
      }
      changed = true;
    }
    if (!changed) break;
  }
  return { config: c, changes };
}

// ---------------------------------------------------------------------------
// Budget
// ---------------------------------------------------------------------------

function tryStep(
  c: BuildConfig,
  group: PartGroup,
  dir: 1 | -1,
  locked: Set<ConfigKey>,
): BuildConfig | null {
  const opts = optionsFor(group);
  const i = indexIn(group, c[group]);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= opts.length) return null;
  const moved = { ...c, [group]: opts[j].id } as BuildConfig;
  const { config } = normalize(moved, new Set<ConfigKey>(Array.from(locked).concat(group)));
  if (Array.from(locked).some((k) => config[k] !== c[k])) return null;
  return config;
}

function withinCap(c: BuildConfig, group: PartGroup): boolean {
  const cap = CAPS[c.purpose][group];
  return !cap || indexIn(group, c[group]) <= indexIn(group, cap);
}

/**
 * Spends the budget on what matters for the purpose. Locked parts (what the
 * customer asked for or set by hand) are never changed.
 */
export function fitToBudget(
  start: BuildConfig,
  budget: number,
  locked: Set<ConfigKey>,
  prices: BuilderPrices,
): { config: BuildConfig; notes: string[]; overBudget: boolean } {
  let c = normalize(start, locked).config;
  const notes: string[] = [];
  const priority = PRIORITY[c.purpose].filter((g) => FIT_GROUPS.includes(g));
  const downOrder = [
    ...FIT_GROUPS.filter((g) => !priority.includes(g)),
    ...[...priority].reverse(),
  ].filter((g) => !locked.has(g));

  // 1. Too expensive: step parts down in turns, least important first.
  for (let round = 0; round < 12 && priceOf(c, prices) > budget; round++) {
    let moved = false;
    for (const g of downOrder) {
      if (priceOf(c, prices) <= budget) break;
      const next = tryStep(c, g, -1, locked);
      if (next && priceOf(next, prices) < priceOf(c, prices)) {
        c = next;
        moved = true;
      }
    }
    if (!moved) break;
  }

  // 2. Still too expensive: refurbished Grade A, if the customer didn't ask for new.
  if (priceOf(c, prices) > budget && !locked.has("condition") && c.condition === "new") {
    const refurb = { ...c, condition: "refurb" as const };
    if (priceOf(refurb, prices) <= budget) {
      c = refurb;
      notes.push("Switched to refurbished (Grade A) to fit your budget.");
    } else {
      notes.push(`Refurbished (Grade A), this comes to TSh ${priceOf(refurb, prices).toLocaleString("en-TZ")}.`);
    }
  }

  // 3. Money left: upgrade one step at a time, taking turns in order of importance.
  for (let round = 0; round < 12; round++) {
    let moved = false;
    for (const g of priority) {
      if (locked.has(g)) continue;
      const next = tryStep(c, g, 1, locked);
      if (next && withinCap(next, g) && priceOf(next, prices) <= budget) {
        c = next;
        moved = true;
      }
    }
    if (!moved) break;
  }

  return { config: c, notes, overBudget: priceOf(c, prices) > budget };
}

// ---------------------------------------------------------------------------
// Reading a request
// ---------------------------------------------------------------------------

export type ParsedRequest = {
  wishes: Partial<BuildConfig>;
  purpose?: Purpose;
  budget?: number;
  notes: string[];
  /** True when the text is about a laptop (not, say, a mouse). */
  laptopIntent: boolean;
  wantsMac: boolean;
};

const SW_NUM: Record<string, number> = {
  moja: 1, mbili: 2, tatu: 3, nne: 4, tano: 5, sita: 6, saba: 7, nane: 8, tisa: 9, kumi: 10,
};

function num(s: string): number {
  return SW_NUM[s] ?? parseFloat(s);
}

const PURPOSE_WORDS: Record<Purpose, RegExp> = {
  gaming: /\b(gam(e|es|ing|er)|michezo|pubg|fortnite|gta|valorant|fifa|fc ?2\d|call of duty|cod|warzone|cs2|apex|esports?|rgb)\b/g,
  creator: /\b(edit(ing|or)?|video|premiere|davinci|after ?effects|photoshop|lightroom|illustrator|design(er|ing)?|graphics? design|3d|blender|render(ing)?|autocad|revit|archicad|architect(ure)?|creator|youtube|content|photograph(y|er)|music production|fl studio|animation)\b/g,
  coding: /\b(cod(e|ing|er)|programm(ing|er)|developer|software|data science|machine learning|ml|ai|android studio|docker|python|java(script)?|engineering)\b/g,
  business: /\b(office|business|excel|accounting|accountant|work|kazi|ofisi|biashara|email|presentations?|meetings?)\b/g,
  student: /\b(student|school|university|college|chuo|shule|mwanafunzi|assignments?|study|studying|notes|research|class(es)?|campus)\b/g,
};

const BRAND_WORDS: { brand: BrandId; re: RegExp; purpose?: Purpose }[] = [
  { brand: "apple", re: /\b(macbook|mac|apple)\b/ },
  { brand: "lenovo", re: /\b(legion|loq)\b/, purpose: "gaming" },
  { brand: "lenovo", re: /\b(thinkpad|thinkbook)\b/, purpose: "business" },
  { brand: "lenovo", re: /\b(lenovo|ideapad|yoga)\b/ },
  { brand: "hp", re: /\b(omen|victus)\b/, purpose: "gaming" },
  { brand: "hp", re: /\b(elitebook|probook)\b/, purpose: "business" },
  { brand: "hp", re: /\b(hp|pavilion|envy|spectre)\b/ },
  { brand: "dell", re: /\b(alienware)\b/, purpose: "gaming" },
  { brand: "dell", re: /\b(latitude|vostro)\b/, purpose: "business" },
  { brand: "dell", re: /\b(dell|xps|inspiron)\b/ },
  { brand: "asus", re: /\b(rog|tuf|strix|zephyrus)\b/, purpose: "gaming" },
  { brand: "asus", re: /\b(asus|zenbook|vivobook|proart)\b/ },
  { brand: "acer", re: /\b(nitro|predator)\b/, purpose: "gaming" },
  { brand: "acer", re: /\b(acer|aspire|swift)\b/ },
  { brand: "msi", re: /\b(msi)\b/ },
];

/** Graphics chips customers might name, with rough power to find our nearest option. */
const GPU_POWER: Record<string, number> = {
  "1650": 0.6, "2050": 0.6, "3050": 1, "3060": 2.4, "3070": 3.2, "3080": 4, "4050": 2, "4060": 3,
  "4070": 3.6, "4080": 5, "4090": 5.8, "5050": 2.6, "5060": 3.8, "5070": 4.4, "5070ti": 5, "5080": 5.8, "5090": 6.5,
};

function nearest<T>(items: T[], score: (t: T) => number): T {
  return items.reduce((best, t) => (score(t) < score(best) ? t : best), items[0]);
}

function parseBudget(t: string, notes: string[]): number | undefined {
  // US dollars
  const usd = t.match(/\$\s?(\d+(?:\.\d+)?)\s*(k)?\b|(\d+(?:\.\d+)?)\s*(k)?\s*(usd|dollars?)\b/);
  if (usd) {
    const n = parseFloat(usd[1] ?? usd[3]) * (usd[2] || usd[4] ? 1000 : 1);
    if (n >= 100) {
      notes.push(`Budget read as $${Math.round(n).toLocaleString("en-US")} ≈ TSh ${Math.round(n * USD_TO_TZS).toLocaleString("en-TZ")}.`);
      return n * USD_TO_TZS;
    }
  }
  let total = 0;
  const swNum = "(\\d+(?:\\.\\d+)?|moja|mbili|tatu|nne|tano|sita|saba|nane|tisa|kumi)";
  const mil =
    t.match(/(\d+(?:\.\d+)?)\s*(m|mil|mln|million|millions)\b/) ??
    t.match(new RegExp(`\\bmilioni\\s*${swNum}`)) ??
    t.match(/(\d+(?:\.\d+)?)\s*milioni\b/);
  if (mil) total += num(mil[1]) * 1_000_000;
  const laki = t.match(new RegExp(`\\blaki\\s*${swNum}`));
  if (laki) total += num(laki[1]) * 100_000;
  if (!total) {
    const k = t.match(/\b(\d{3,4}(?:\.\d+)?)\s*k\b/) ?? t.match(/\belfu\s*(\d{3,4})\b/);
    if (k) total = parseFloat(k[1]) * 1000;
  }
  if (!total) {
    const plain = t.match(/\b(\d{6,8})\b/);
    if (plain) total = parseInt(plain[1], 10);
  }
  return total >= 200_000 && total <= 60_000_000 ? total : undefined;
}

export function parseRequest(text: string): ParsedRequest {
  const t = ` ${text.toLowerCase().replace(/(\d)[,\s](?=\d{3}\b)/g, "$1").replace(/[“”″]/g, '"')} `;
  const wishes: Partial<BuildConfig> = {};
  const notes: string[] = [];

  // Purpose: the theme with the most matching words wins.
  let purpose: Purpose | undefined;
  let best = 0;
  for (const p of ["gaming", "creator", "coding", "business", "student"] as Purpose[]) {
    const hits = t.match(PURPOSE_WORDS[p])?.length ?? 0;
    if (hits > best) {
      best = hits;
      purpose = p;
    }
  }

  // Brand (and sub-brands that also say what it's for)
  for (const b of BRAND_WORDS) {
    if (b.re.test(t)) {
      wishes.brand = b.brand;
      if (b.purpose && !purpose) purpose = b.purpose;
      break;
    }
  }

  // Memory and storage
  for (const m of Array.from(t.matchAll(/(\d+(?:\.\d+)?)\s*(gb|tb)\b\s*(ram|memory|ddr\d?|ssd|storage|hdd|nvme|rom|hard ?disk)?/g))) {
    const n = parseFloat(m[1]) * (m[2] === "tb" ? 1024 : 1);
    const kind = m[3] ?? "";
    const isRam = /ram|memory|ddr/.test(kind) || (!kind && m[2] === "gb" && n <= 64);
    if (isRam) {
      wishes.ram = (RAMS.find((r) => r.gb >= n) ?? RAMS[RAMS.length - 1]).id;
    } else {
      wishes.ssd = (SSDS.find((s) => s.gb >= n) ?? SSDS[SSDS.length - 1]).id;
    }
  }
  const ramWord = t.match(/\bram\s*(?:of\s*)?(\d{1,2})\b/);
  if (ramWord && !wishes.ram) {
    const n = parseInt(ramWord[1], 10);
    wishes.ram = (RAMS.find((r) => r.gb >= n) ?? RAMS[RAMS.length - 1]).id;
  }

  // Graphics
  const gpuMatch = t.match(/\b(rtx|gtx|geforce)\s*-?(\d{4})\s*(ti)?\b/);
  if (gpuMatch) {
    const key = `${gpuMatch[2]}${gpuMatch[3] ? "ti" : ""}`;
    const exact = GPUS.find((g) => g.id === `rtx${key}`);
    const power = GPU_POWER[key] ?? GPU_POWER[gpuMatch[2]];
    const pick = exact ?? (power != null ? nearest(GPUS.slice(1), (g) => Math.abs(g.power - power)) : undefined);
    if (pick) {
      wishes.gpu = pick.id;
      if (!exact) notes.push(`${gpuMatch[1].toUpperCase()} ${gpuMatch[2]}${gpuMatch[3] ? " Ti" : ""}: the closest we build is the ${pick.short}.`);
    }
  } else if (/\b(1650|2050|30[5-8]0|40[5-9]0|50[5-9]0)\s*(ti)?\b/.test(t)) {
    const m = t.match(/\b(1650|2050|30[5-8]0|40[5-9]0|50[5-9]0)\s*(ti)?\b/)!;
    const key = `${m[1]}${m[2] ? "ti" : ""}`;
    const exact = GPUS.find((g) => g.id === `rtx${key}`);
    const power = GPU_POWER[key] ?? GPU_POWER[m[1]];
    wishes.gpu = (exact ?? nearest(GPUS.slice(1), (g) => Math.abs(g.power - power))).id;
  } else if (/\b(no (gpu|graphics card)|integrated)\b/.test(t)) {
    wishes.gpu = "igpu";
  } else if (/\b(graphics card|dedicated (gpu|graphics)|nvidia|gpu)\b/.test(t)) {
    wishes.gpu = "rtx3050";
  }

  // Processor
  const intel = t.match(/\b(?:core\s*)?i([3579])\b/);
  const ryzen = t.match(/\bryzen\s*([3579])\b/);
  const ultra = t.match(/\b(?:core\s*)?ultra\s*([579])\b/);
  const tierDigit = ultra?.[1] ?? intel?.[1] ?? ryzen?.[1];
  if (tierDigit) {
    wishes.cpu = ({ "3": "entry", "5": "mid", "7": "high", "9": "top" } as const)[tierDigit as "3" | "5" | "7" | "9"];
  } else if (/\b(celeron|pentium|athlon)\b/.test(t)) {
    wishes.cpu = "entry";
  }

  // Screen size
  const inch = t.match(/\b(1[3-8](?:\.\d)?)\s*(?:"|''|inch(?:es)?\b|in\b|-inch\b)/);
  if (inch) {
    const n = parseFloat(inch[1]);
    wishes.size = nearest(SIZES, (s) => Math.abs(s.inches - n)).id;
  } else if (/\b(big|large|kubwa) (screen|display|skrini)\b|\bskrini kubwa\b/.test(t)) {
    wishes.size = "16";
  } else if (/\b(small|compact|light(weight)?|portable|nyepesi|ndogo|thin)\b/.test(t)) {
    wishes.size = "14";
  }

  // Display
  if (/\boled\b/.test(t)) wishes.display = "oled";
  else if (/\b(qhd|2k|1440p|2\.5k|3k|4k|uhd|retina)\b/.test(t)) {
    wishes.display = "qhd165";
    if (/\b(4k|uhd)\b/.test(t)) notes.push("4K: the sharpest panel we build is QHD+ (or 2.8K OLED).");
  } else {
    const hz = t.match(/\b(\d{2,3})\s*hz\b/);
    if (hz) wishes.display = parseInt(hz[1], 10) > 144 ? "qhd165" : parseInt(hz[1], 10) > 60 ? "fhd144" : "fhd";
  }
  if (/\btouch ?screen|\btouch\b/.test(t)) notes.push("Touchscreen: ask us on WhatsApp, availability varies.");

  // Condition and colour
  if (/\b(refurb(ished)?|used|ex[- ]?uk|second[- ]?hand|mtumba|imetumika)\b/.test(t)) wishes.condition = "refurb";
  else if (/\b(brand new|mpya)\b/.test(t)) wishes.condition = "new";
  if (/\b(black|nyeusi)\b/.test(t)) wishes.color = "black";
  else if (/\b(silver|grey|gray|fedha)\b/.test(t)) wishes.color = "silver";
  else if (/\b(blue|bluu)\b/.test(t)) wishes.color = "blue";

  const budget = parseBudget(t, notes);
  const wantsMac = /\b(macbook|mac|apple)\b/.test(t);

  const accessory = /\b(mouse|stand|bag|backpack|keyboard|headphones?|headset|charger|cable|sleeve|case|pen|hub|webcam|speaker)\b/.test(t);
  const laptopWord = /\b(laptop|laptops|computer|kompyuta|pc|notebook|machine|build|specs?)\b/.test(t);
  const specCount = ["ram", "ssd", "gpu", "cpu", "size", "display"].filter((k) => k in wishes).length;
  const laptopIntent =
    laptopWord || wantsMac || specCount > 0 || (!accessory && (purpose != null || budget != null));

  return { wishes, purpose, budget, notes, laptopIntent, wantsMac };
}

// ---------------------------------------------------------------------------
// Request → machine
// ---------------------------------------------------------------------------

export type BuildResult = {
  config: BuildConfig;
  /** Parts the customer asked for; the budget and fixes leave these alone. */
  locked: ConfigKey[];
  budget?: number;
  notes: string[];
  overBudget: boolean;
};

export function buildFromRequest(parsed: ParsedRequest, prices: BuilderPrices): BuildResult {
  const gpuWish = GPUS.find((g) => g.id === parsed.wishes.gpu);
  const purpose: Purpose =
    parsed.purpose ?? (gpuWish && gpuWish.power >= 2 ? "gaming" : parsed.wishes.display === "oled" ? "creator" : "student");
  const start: BuildConfig = { ...defaultConfig(purpose), ...parsed.wishes, purpose };
  const lockedSet = new Set(Object.keys(parsed.wishes) as ConfigKey[]);
  const fixed = normalize(start, lockedSet);
  const notes = [...parsed.notes, ...fixed.changes];

  if (parsed.budget) {
    const fit = fitToBudget(fixed.config, parsed.budget, lockedSet, prices);
    notes.push(...fit.notes);
    if (fit.overBudget) {
      notes.unshift(
        `Your budget is TSh ${Math.round(parsed.budget).toLocaleString("en-TZ")}. This is the closest we can build${lockedSet.size ? " with your must-haves" : ""}.`,
      );
    }
    return { config: fit.config, locked: Array.from(lockedSet), budget: parsed.budget, notes, overBudget: fit.overBudget };
  }
  return { config: fixed.config, locked: Array.from(lockedSet), notes, overBudget: false };
}

// ---------------------------------------------------------------------------
// Describing a machine
// ---------------------------------------------------------------------------

export type MachineInfo = {
  name: string;
  summary: string;
  price: number;
  scores: { gaming: number; creative: number; everyday: number; portability: number };
  batteryHours: number;
  weightKg: number;
  goodFor: string[];
  similarTo: string;
};

const SERIES: Record<Purpose, string> = {
  student: "Scholar",
  business: "Executive",
  coding: "Dev",
  creator: "Studio",
  gaming: "Strike",
};

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

export function describe(c: BuildConfig, prices: BuilderPrices): MachineInfo {
  const size = sizeOf(c);
  const cpu = cpuOf(c);
  const gpu = gpuOf(c);
  const ram = ramOf(c);
  const ssd = ssdOf(c);
  const display = displayOf(c);

  const ramPts = ({ 8: 3, 16: 12, 32: 20, 64: 24 } as Record<number, number>)[ram.gb] ?? 10;
  const gaming = clamp(Math.round((gpu.power / 5.8) * 78 + cpu.tier * 3 + (ram.gb >= 16 ? 5 : 0) + (display.refreshHz >= 144 ? 5 : 0)));
  const creative = clamp(Math.round(cpu.tier * 10 + (gpu.power / 5.8) * 25 + ramPts + display.quality * 5 + (ssd.gb >= 1024 ? 6 : 2)));
  const everyday = clamp(Math.round(50 + cpu.tier * 8 + (ram.gb >= 16 ? 12 : 0) + (ssd.gb >= 512 ? 6 : 0) + (display.quality > 0 ? 4 : 0)));
  const weightKg = Math.round((size.weightKg + gpu.power * 0.07 + (cpu.tier === 4 ? 0.1 : 0)) * 10) / 10;
  const portability = clamp(Math.round(((3.2 - weightKg) / 2.1) * 100));
  const batteryHours = Math.round(
    clamp(
      10 - gpu.power * 1.1 - (cpu.tier - 2) * 0.6 - (display.refreshHz >= 144 ? 0.8 : 0) - (display.oled ? 0.5 : 0) - (size.inches >= 16 ? 0.5 : 0),
      3,
      13,
    ),
  );

  const goodFor: string[] = [];
  if (gaming >= 75) goodFor.push("AAA games on high to ultra");
  else if (gaming >= 45) goodFor.push("Valorant, FC and Fortnite at high FPS");
  else if (gaming >= 20) goodFor.push("Light gaming");
  if (creative >= 80) goodFor.push("4K video editing and 3D");
  else if (creative >= 58) goodFor.push("1080p video and photo editing");
  if (ram.gb >= 16 && cpu.tier >= 3) goodFor.push("Coding with Docker and big projects");
  if (everyday >= 70) goodFor.push("Assignments, Office and Zoom");
  if (batteryHours >= 9) goodFor.push("All-day battery");
  if (portability >= 65) goodFor.push("Easy to carry to class");

  const hintKey =
    c.purpose === "creator"
      ? "creator"
      : c.purpose === "business" || c.purpose === "coding"
        ? gpu.power >= 2 ? "creator" : "business"
        : c.purpose === "gaming" || gpu.power >= 2
          ? gpu.power >= 4.5 ? "highGaming" : "budgetGaming"
          : "everyday";
  const hints = MODEL_HINTS[hintKey];
  const similarTo =
    c.brand !== "any" && hints[c.brand]
      ? hints[c.brand]!
      : (["lenovo", "hp", "asus"] as BrandId[]).map((b) => hints[b]).filter(Boolean).join(", ");

  const series = SERIES[c.purpose];
  const name = `QR ${series} ${Math.floor(size.inches)}${gpu.power >= 5 ? " Ultra" : gpu.power >= 3 ? " Pro" : ""}`;
  const summary = [
    cpu.short,
    gpu.power > 0 ? gpu.short : null,
    ram.short,
    ssd.short,
    `${size.label} ${display.short}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    name,
    summary,
    price: priceOf(c, prices),
    scores: { gaming, creative, everyday, portability },
    batteryHours,
    weightKg,
    goodFor: goodFor.slice(0, 4),
    similarTo,
  };
}

/** Query string for a build, so it can be shared and reopened. */
export function configToQuery(c: BuildConfig, budget?: number): string {
  const p = new URLSearchParams({
    purpose: c.purpose,
    size: c.size,
    cpu: c.cpu,
    gpu: c.gpu,
    ram: c.ram,
    ssd: c.ssd,
    display: c.display,
    brand: c.brand,
    condition: c.condition,
    color: c.color,
  });
  if (budget) p.set("budget", String(Math.round(budget)));
  return p.toString();
}

export function whatsappOrderText(c: BuildConfig, info: MachineInfo, link: string): string {
  return [
    "Hello Quantum Razer, I built this laptop on your website:",
    "",
    `*${info.name}* (${purposeLabel(c.purpose)})`,
    `• Processor: ${cpuOf(c).label}`,
    `• Graphics: ${gpuOf(c).label}`,
    `• Memory: ${ramOf(c).label}`,
    `• Storage: ${ssdOf(c).label} SSD`,
    `• Screen: ${sizeOf(c).label} ${displayOf(c).label}`,
    `• Brand: ${brandLabel(c.brand)} · ${c.condition === "refurb" ? "Refurbished (Grade A)" : "Brand new"} · ${colorOf(c).label}`,
    "",
    `Estimated price: TSh ${info.price.toLocaleString("en-TZ")}`,
    "",
    "Is it available? What is the final price?",
    link,
  ].join("\n");
}
