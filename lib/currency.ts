/**
 * Store is priced and displayed in Tanzanian Shillings (TZS), whole shillings.
 * Prices are final: no tax is added at checkout.
 */

export const STORE_CURRENCY = "TZS";
export const STORE_LOCALE = "en-TZ";
export const STORE_REGION_LABEL = "Tanzania";

/** Upper bound for PLP price range filter (TZS). */
export const PLP_PRICE_SLIDER_MAX = 12_000_000;

export function formatMoney(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat(STORE_LOCALE, {
    style: "currency",
    currency: STORE_CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rounded);
}

/**
 * Per-product display: TSh (Tanzanian shilling, written form), TZS (Intl), or USD.
 * Numeric `amount` is the major unit (whole shillings for TSH/TZS, dollars for USD).
 */
export function formatPrice(amount: number, currency: string = "USD"): string {
  const c = (currency || "USD").toUpperCase();
  if (c === "TSH") {
    return `TSh ${Math.round(amount).toLocaleString("en-TZ")}`;
  }
  if (c === "TZS") {
    return formatMoney(amount);
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Delivery is free on every order. */
export const DELIVERY_FEE = 0;
