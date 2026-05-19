import { formatPrice } from "@/lib/currency"

/**
 * Static FX rates for display conversion (1 unit of currency → USD).
 * Update periodically; checkout still charges in the seller's listing currency.
 */
const UNITS_PER_USD: Record<string, number> = {
  usd: 1,
  eur: 0.92,
  gbp: 0.79,
  jpy: 150,
  cad: 1.36,
  aud: 1.52,
  ugx: 3700,
  kes: 129,
  tzs: 2500,
  rwf: 1100,
  ngn: 1600,
  ghs: 15,
  zar: 18,
  inr: 83,
  aed: 3.67,
  egp: 48,
  mad: 10,
  xof: 600,
  etb: 56,
  cny: 7.2,
  brl: 5,
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string
): number {
  const from = fromCurrency.toLowerCase()
  const to = toCurrency.toLowerCase()
  if (from === to) return amount
  if (!amount || Number.isNaN(amount)) return 0

  const fromRate = UNITS_PER_USD[from] ?? 1
  const toRate = UNITS_PER_USD[to] ?? 1
  const inUsd = amount / fromRate
  return inUsd * toRate
}

export function formatConvertedPrice(
  amount: number | string,
  fromCurrency: string,
  toCurrency: string
): string {
  const value = typeof amount === "string" ? parseFloat(amount) : amount
  const converted = convertCurrency(value, fromCurrency, toCurrency)
  return formatPrice(converted, toCurrency)
}
