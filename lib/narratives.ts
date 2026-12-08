import { whatsappLink } from "./constants";

export type NarrativeId =
  | "story"
  | "delivery"
  | "payment"
  | "quality"
  | "reviews"
  | "carry"
  | "desk"
  | "hoops"
  | "sound"
  | "office"
  | "studio"
  | "home";

export interface Narrative {
  id: NarrativeId;
  /** Optional clip; themes without one show the photo with a slow zoom. */
  heroVideo: string | null;
  heroPoster: string;
  /** Which part of the picture stays in view on narrow screens (CSS position). */
  heroFocus?: string;
  /** "side": on wide screens show the photo whole on the right over a blurred copy (for tall or square photos). */
  heroLayout?: "cover" | "side";
  headline: string[];
  subheadline: string;
  ctaPrimary: string;
  ctaSecondary: string;
  ctaPrimaryHref: string;
  ctaSecondaryHref: string;
  eyebrow: string;
  featuredSlug: string;
  accentWord: number;
  /** Category slugs this slide sells; it is shown only when one of them has products in stock. */
  requires?: string[];
  /** Optional counters shown on the slide (they count up when it appears). */
  stats?: NarrativeStat[];
}

/** Real review figures from the database, when the shop has any reviews. */
export interface ReviewSummary {
  average: number;
  count: number;
}

export interface NarrativeStat {
  value: number;
  /** Digits after the decimal point, e.g. 1 for "4.9". */
  decimals?: number;
  suffix: string;
  label: string;
}

export const NARRATIVES: Record<NarrativeId, Narrative> = {
  story: {
    id: "story",
    heroVideo: null,
    heroPoster: "/hero/own-story.jpg",
    heroFocus: "50% 50%",
    heroLayout: "side",
    headline: ["Quantum Razer.", "For", "students."],
    subheadline:
      "Gear for lectures, assignments and late-night study, explained without the jargon.",
    ctaPrimary: "Shop Now",
    ctaSecondary: "Contact Us",
    ctaPrimaryHref: "/products",
    ctaSecondaryHref: "/help",
    eyebrow: "For students",
    featuredSlug: "asus-rog-zephyrus-g16",
    accentWord: 0,
  },
  delivery: {
    id: "delivery",
    heroVideo: null,
    heroPoster: "/hero/own-delivery.jpg",
    heroFocus: "62% 45%",
    headline: ["Free", "delivery.", "Every order."],
    subheadline: "We bring your order to your door at no extra cost. No minimum spend, no surprise fees.",
    ctaPrimary: "Shop Now",
    ctaSecondary: "Ask on WhatsApp",
    ctaPrimaryHref: "/products",
    ctaSecondaryHref: whatsappLink("Hello Quantum Razer, I have a question about delivery."),
    eyebrow: "Free delivery",
    featuredSlug: "wesley-backpack-premium",
    accentWord: 0,
  },
  payment: {
    id: "payment",
    heroVideo: null,
    heroPoster: "/hero/own-payment.jpg",
    heroFocus: "50% 55%",
    heroLayout: "side",
    headline: ["Easy", "payment.", "Your way."],
    subheadline: "Pay securely in seconds with M-Pesa, Mixx by Yas, Airtel Money, HaloPesa or card.",
    ctaPrimary: "Shop Now",
    ctaSecondary: "How it works",
    ctaPrimaryHref: "/products",
    ctaSecondaryHref: "/help",
    eyebrow: "Easy payment",
    featuredSlug: "x2-wireless-mouse",
    accentWord: 0,
  },
  quality: {
    id: "quality",
    heroVideo: null,
    heroPoster: "/hero/own-quality.jpg",
    heroFocus: "55% 30%",
    heroLayout: "side",
    headline: ["Quality", "you can", "feel."],
    subheadline: "Genuine products, checked before they leave our shop, so what you unbox is what you ordered.",
    ctaPrimary: "Shop Now",
    ctaSecondary: "Build a Laptop",
    ctaPrimaryHref: "/products",
    ctaSecondaryHref: "/build",
    eyebrow: "Quality products",
    featuredSlug: "laptop-stand-aluminium",
    accentWord: 0,
  },
  reviews: {
    id: "reviews",
    requires: ["__real_reviews"],
    heroVideo: null,
    heroPoster: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1920&q=85&fit=crop",
    headline: ["Rated", "by our", "customers."],
    subheadline: "Read what buyers say on every product page, then pick yours with confidence.",
    ctaPrimary: "Shop Popular Products",
    ctaSecondary: "See What's New",
    ctaPrimaryHref: "/products?sort=popular",
    ctaSecondaryHref: "/products?sort=newest",
    eyebrow: "Reviews",
    featuredSlug: "asus-rog-zephyrus-g16",
    accentWord: 0,
  },
  carry: {
    id: "carry",
    requires: ["laptop-bags"],
    heroVideo: null,
    heroFocus: "50% 50%",
    heroPoster: "/hero/own-carry.jpg",
    heroLayout: "side",
    headline: ["Carry it all.", "Campus to", "anywhere."],
    subheadline: "Wesley and Gear backpacks with padded laptop sleeves, built for daily commutes and weekend trips.",
    ctaPrimary: "Shop Backpacks",
    ctaSecondary: "Shop Accessories",
    ctaPrimaryHref: "/products?category=laptop-bags",
    ctaSecondaryHref: "/products?category=accessories",
    eyebrow: "Backpacks",
    featuredSlug: "wesley-backpack-premium",
    accentWord: 0,
  },
  desk: {
    id: "desk",
    requires: ["accessories"],
    heroVideo: null,
    heroFocus: "58% 50%",
    heroPoster: "/hero/own-desk.jpg",
    heroLayout: "side",
    headline: ["Level up", "your desk."],
    subheadline: "Raise your screen with an aluminium laptop stand and work smoother with a wireless mouse.",
    ctaPrimary: "Shop Accessories",
    ctaSecondary: "Shop Backpacks",
    ctaPrimaryHref: "/products?category=accessories",
    ctaSecondaryHref: "/products?category=laptop-bags",
    eyebrow: "Desk setup",
    featuredSlug: "laptop-stand-aluminium",
    accentWord: 1,
  },
  hoops: {
    id: "hoops",
    requires: ["laptops"],
    heroVideo: null,
    heroPoster: "https://images.unsplash.com/photo-1630794180018-433d915c34ac?w=1920&q=85&fit=crop",
    headline: ["Game", "on.", "Anywhere."],
    subheadline: "Smooth motion, fast refresh rates, and the power to play anything, at your desk or on the couch.",
    ctaPrimary: "Shop Gaming Laptops",
    ctaSecondary: "See Accessories",
    ctaPrimaryHref: "/products?category=laptops&sport=Gaming",
    ctaSecondaryHref: "/products?category=accessories",
    eyebrow: "Gaming laptops",
    featuredSlug: "asus-rog-zephyrus-g16",
    accentWord: 1,
  },
  sound: {
    id: "sound",
    requires: ["laptops"],
    heroVideo: null,
    heroPoster: "/hero/sound.jpg",
    headline: ["Turn it", "up.", "Feel it."],
    subheadline: "Recording, playlists, and calls — laptops that keep rhythm with your day.",
    ctaPrimary: "Shop Laptops",
    ctaSecondary: "Browse Headphones",
    ctaPrimaryHref: "/products?category=laptops",
    ctaSecondaryHref: "/products?category=accessories",
    eyebrow: "Music & sound",
    featuredSlug: "macbook-pro-14-m3",
    accentWord: 1,
  },
  office: {
    id: "office",
    requires: ["laptops"],
    heroVideo: null,
    heroPoster: "/hero/office.jpg",
    headline: ["Meetings.", "Deadlines.", "Done."],
    subheadline: "Reliable laptops for video calls, documents, and the work that actually pays the bills.",
    ctaPrimary: "Shop Work Laptops",
    ctaSecondary: "Browse Accessories",
    ctaPrimaryHref: "/products?category=laptops",
    ctaSecondaryHref: "/products?category=accessories",
    eyebrow: "Office ready",
    featuredSlug: "lenovo-thinkpad-x1-carbon-gen12",
    accentWord: 2,
  },
  studio: {
    id: "studio",
    requires: ["laptops"],
    heroVideo: null,
    heroPoster: "https://images.unsplash.com/photo-1611078489935-0cb964de46d6?w=1920&q=85&fit=crop",
    headline: ["Create", "without", "waiting."],
    subheadline: "Color-accurate screens and speed for photo, video, and everything you publish.",
    ctaPrimary: "Shop Creative Laptops",
    ctaSecondary: "See Accessories",
    ctaPrimaryHref: "/products?category=laptops&is_featured=true",
    ctaSecondaryHref: "/products?category=accessories",
    eyebrow: "Studio power",
    featuredSlug: "asus-proart-studiobook-16",
    accentWord: 0,
  },
  home: {
    id: "home",
    requires: ["laptops"],
    heroVideo: null,
    heroPoster: "/hero/home.jpg",
    heroFocus: "62% 50%",
    headline: ["Movies.", "Shows.", "Chill."],
    subheadline: "Big, clear screens for streaming, browsing, and lazy Sundays at home.",
    ctaPrimary: "Shop Entertainment Laptops",
    ctaSecondary: "See Accessories",
    ctaPrimaryHref: "/products?category=laptops",
    ctaSecondaryHref: "/products?category=accessories",
    eyebrow: "Home & streaming",
    featuredSlug: "samsung-galaxy-book4-ultra",
    accentWord: 2,
  },
};

export const NARRATIVE_ORDER: NarrativeId[] = [
  "story",
  "delivery",
  "payment",
  "quality",
  "reviews",
  "carry",
  "desk",
  "hoops",
  "sound",
  "office",
  "studio",
  "home",
];

export function getNextNarrative(current: NarrativeId | null, order: NarrativeId[] = NARRATIVE_ORDER): NarrativeId {
  if (!current) return order[0];
  const idx = order.indexOf(current);
  if (idx < 0) return order[0];
  return order[(idx + 1) % order.length];
}

/** Slides worth showing, given the category slugs that have products in stock. */
export function availableNarratives(inStockCategories: string[] | null): NarrativeId[] {
  if (!inStockCategories) return NARRATIVE_ORDER;
  const have = new Set(inStockCategories);
  const order = NARRATIVE_ORDER.filter((id) => {
    const req = NARRATIVES[id].requires;
    return !req || req.some((c) => have.has(c));
  });
  return order.length > 0 ? order : NARRATIVE_ORDER;
}

export function isNarrativeId(value: string): value is NarrativeId {
  return (NARRATIVE_ORDER as string[]).includes(value);
}

export type CategoryCardKey = "creator" | "gaming" | "bags" | "peripherals" | "gadgets";

export const CATEGORY_ORDER_BY_NARRATIVE: Record<NarrativeId, CategoryCardKey[]> = {
  story: ["creator", "gaming", "bags", "peripherals", "gadgets"],
  delivery: ["bags", "peripherals", "creator", "gaming", "gadgets"],
  payment: ["peripherals", "bags", "creator", "gaming", "gadgets"],
  quality: ["creator", "gaming", "bags", "peripherals", "gadgets"],
  reviews: ["creator", "gaming", "bags", "peripherals", "gadgets"],
  carry: ["bags", "peripherals", "creator", "gaming", "gadgets"],
  desk: ["peripherals", "bags", "creator", "gaming", "gadgets"],
  hoops: ["gaming", "creator", "peripherals", "bags", "gadgets"],
  sound: ["peripherals", "gadgets", "creator", "gaming", "bags"],
  office: ["bags", "peripherals", "creator", "gaming", "gadgets"],
  studio: ["creator", "gaming", "peripherals", "bags", "gadgets"],
  home: ["gaming", "gadgets", "creator", "bags", "peripherals"],
};
