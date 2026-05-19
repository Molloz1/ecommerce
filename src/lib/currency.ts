// ─── Currency utilities ───────────────────────────────────────────────────────
// Centralises all currency formatting so the same logic is used in the
// checkout page, cart summary, order history, and Stripe amount calculations.

// True zero-decimal for Stripe API — pass the major unit as-is (no ×100).
// https://stripe.com/docs/currencies#zero-decimal
export const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw",
  "mga", "pyg", "rwf", "vnd", "vuv", "xaf", "xof", "xpf",
])

/** Whole major units in UI and checkout (includes UGX). */
export const INTEGER_MAJOR_CURRENCIES = new Set([
  ...ZERO_DECIMAL_CURRENCIES,
  "ugx", // Stripe: effectively zero-decimal — API amount = major × 100
])

/** Stripe requires checkout totals ≥ ~$0.50 USD equivalent. */
const MIN_USD = 0.5

/** Units of currency per 1 USD (for minimum calculations). */
const UNITS_PER_USD: Record<string, number> = {
  usd: 1,
  eur: 0.92,
  gbp: 0.79,
  ugx: 3700,
  kes: 129,
  tzs: 2500,
  rwf: 1100,
  ngn: 1600,
  ghs: 15,
  zar: 18,
  cad: 1.36,
  aud: 1.52,
  inr: 83,
  aed: 3.67,
}

/** Main-currency amount → approximate USD (e.g. 500 UGX → ~$0.13). */
export function amountInUsd(amount: number, currency: string): number {
  const rate = UNITS_PER_USD[currency.toLowerCase()] ?? 1
  if (!amount || Number.isNaN(amount)) return 0
  return amount / rate
}

/** Lowest allowed product/list price in the seller's currency. */
export function getMinimumListPrice(currency: string): number {
  const code = currency.toLowerCase()
  const rate = UNITS_PER_USD[code] ?? 1
  const min = Math.ceil(MIN_USD * rate)
  return INTEGER_MAJOR_CURRENCIES.has(code) ? min : Math.max(min, 1)
}

/** Round a main-currency amount before display or Stripe conversion. */
export function roundMajorAmount(amount: number, currency: string): number {
  const code = currency.toLowerCase()
  if (INTEGER_MAJOR_CURRENCIES.has(code)) {
    return Math.round(amount)
  }
  return Math.round(amount * 100) / 100
}

/** Convert a stored price string to a Stripe amount in the currency's smallest unit. */
export function toStripeAmount(price: string, currency: string): number {
  const amount = parseFloat(price || "0")
  const code = currency.toLowerCase()
  const major = roundMajorAmount(amount, currency)
  if (ZERO_DECIMAL_CURRENCIES.has(code)) {
    return major
  }
  // USD, UGX, etc. — minor units (UGX must be divisible by 100 → whole major units)
  return Math.round(major * 100)
}

/** Human-readable minimum for error messages. */
export function minimumLabel(currency: string): string {
  return formatPrice(getMinimumListPrice(currency), currency)
}

/** Sum of line totals in Stripe's smallest currency unit. */
export function cartTotalStripeUnits(
  items: { unitAmount: number; quantity: number }[]
): number {
  return items.reduce((sum, i) => sum + i.unitAmount * i.quantity, 0)
}

/** Stripe units → main currency amount (50000 Stripe units → 500 UGX). */
export function stripeUnitsToAmount(
  totalStripeUnits: number,
  currency: string
): number {
  const code = currency.toLowerCase()
  return ZERO_DECIMAL_CURRENCIES.has(code)
    ? totalStripeUnits
    : totalStripeUnits / 100
}

export function fromStripeAmount(
  amount: number,
  currency: string
): number {
  return stripeUnitsToAmount(amount, currency)
}

export function meetsStripeMinimum(
  totalStripeUnits: number,
  currency: string
): boolean {
  const mainAmount = stripeUnitsToAmount(totalStripeUnits, currency)
  return amountInUsd(mainAmount, currency) >= MIN_USD
}

export function meetsStripeMinimumForPrice(
  price: number | string,
  currency: string
): boolean {
  const amount =
    typeof price === "string" ? parseFloat(price || "0") : price
  return amountInUsd(amount, currency) >= MIN_USD
}

export function stripeMinimumError(currency: string): string {
  return `Order total (including shipping & tax) must be at least ${minimumLabel(currency)} (~$0.50 USD). Increase product prices or add more items to your cart.`
}

export function productPriceTooLowError(currency: string): string {
  return `Price is too low for checkout. Set at least ${minimumLabel(currency)} (≈ $0.50 USD).`
}

// ─── Display formatting ───────────────────────────────────────────────────────

// Currency symbol map (fallback to ISO code if not listed)
const SYMBOLS: Record<string, string> = {
  usd: "$", eur: "€", gbp: "£", jpy: "¥", cad: "CA$", aud: "A$",
  ugx: "USh", kes: "KSh", tzs: "TSh", rwf: "RF", ngn: "₦", ghs: "GH₵",
  zar: "R", inr: "₹", aed: "AED",
}

/**
 * Format a price for display.
 * - Zero-decimal currencies: show as integer with thousands separator
 *   e.g. 50000 UGX → "USh 50,000"
 * - Standard currencies: show with 2 decimal places
 *   e.g. 25 USD → "$25.00"
 */
export function formatPrice(amount: number | string, currency: string): string {
  const code = currency.toLowerCase()
  const symbol = SYMBOLS[code] ?? currency.toUpperCase()
  const value = typeof amount === "string" ? parseFloat(amount) : amount

  if (INTEGER_MAJOR_CURRENCIES.has(code)) {
    // e.g. "USh 50,000"
    return `${symbol} ${Math.round(value).toLocaleString()}`
  }

  // e.g. "$25.00"
  return `${symbol}${value.toFixed(2)}`
}

/**
 * Format a stored Drizzle numeric string for display.
 * Handles null/undefined gracefully.
 */
export function formatStoredPrice(
  price: string | null | undefined,
  currency: string
): string {
  if (!price) return formatPrice(0, currency)
  return formatPrice(parseFloat(price), currency)
}
