// ─── Currency utilities ───────────────────────────────────────────────────────
// Centralises all currency formatting so the same logic is used in the
// checkout page, cart summary, order history, and Stripe amount calculations.

// Zero-decimal currencies per Stripe docs.
// These have no sub-unit — amounts are integers, do NOT multiply by 100.
// https://stripe.com/docs/currencies#zero-decimal
export const ZERO_DECIMAL_CURRENCIES = new Set([
  "bif", "clp", "djf", "gnf", "jpy", "kmf", "krw",
  "mga", "pyg", "rwf", "ugx", "vnd", "vuv", "xaf", "xof", "xpf",
])

// Stripe minimum charge per currency (in the currency's smallest unit).
// Stripe rejects any session whose total converts to less than ~$0.50 USD.
export const STRIPE_MINIMUM: Record<string, number> = {
  usd: 50,     // $0.50
  eur: 50,     // €0.50
  gbp: 30,     // £0.30
  ugx: 1850,   // ~$0.50 (1 USD ≈ 3,700 UGX)
  kes: 65,     // ~$0.50 (1 USD ≈ 129 KES)
  tzs: 1250,   // ~$0.50 (1 USD ≈ 2,500 TZS)
  rwf: 550,    // ~$0.50 (1 USD ≈ 1,100 RWF)
  ngn: 800,    // ~$0.50 (1 USD ≈ 1,600 NGN)
  ghs: 8,      // ~$0.50 (1 USD ≈ 15 GHS)
  zar: 10,     // ~$0.50 (1 USD ≈ 18 ZAR)
  cad: 50,
  aud: 50,
  inr: 50,
  aed: 200,
}

// Human-readable minimum for error messages
const MINIMUM_LABEL: Record<string, string> = {
  ugx: "1,850 UGX",
  kes: "KES 65",
  tzs: "TZS 1,250",
  rwf: "RWF 550",
  ngn: "₦800",
  ghs: "GHS 8",
  zar: "R10",
  usd: "$0.50",
  eur: "€0.50",
  gbp: "£0.30",
}

/** Convert a stored price string to a Stripe amount in the currency's smallest unit. */
export function toStripeAmount(price: string, currency: string): number {
  const amount = parseFloat(price || "0")
  const code = currency.toLowerCase()
  return ZERO_DECIMAL_CURRENCIES.has(code)
    ? Math.round(amount)        // UGX 50000 → 50000
    : Math.round(amount * 100)  // USD 25.00 → 2500
}

/** Get the minimum label for error messages. */
export function minimumLabel(currency: string): string {
  const code = currency.toLowerCase()
  return MINIMUM_LABEL[code] ?? `${STRIPE_MINIMUM[code] ?? 50} ${currency.toUpperCase()}`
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

  if (ZERO_DECIMAL_CURRENCIES.has(code)) {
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
