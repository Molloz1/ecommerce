import { INTEGER_MAJOR_CURRENCIES } from "@/lib/currency"

/** Flat shipping in store currency (not USD). */
export function estimateShipping(subtotal: number, currency: string): number {
  const code = currency.toLowerCase()
  if (INTEGER_MAJOR_CURRENCIES.has(code)) {
    return subtotal >= 100_000 ? 0 : 5_000
  }
  return subtotal >= 100 ? 0 : 9.99
}

export function estimateTax(subtotal: number): number {
  return subtotal * 0.08
}
