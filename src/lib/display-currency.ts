import { formatPrice } from "@/lib/currency"
import { formatConvertedPrice } from "@/lib/exchange-rates"

/** Format an amount in the user's onboarding currency. */
export function formatUserPrice(
  amount: number | string,
  fromCurrency: string,
  userCurrency: string
): string {
  return formatConvertedPrice(amount, fromCurrency, userCurrency)
}

/** Primary display + optional note when charge currency differs. */
export function formatUserPriceWithNote(
  amount: number | string,
  fromCurrency: string,
  userCurrency: string
): { display: string; note: string | null } {
  const from = fromCurrency.toUpperCase()
  const to = userCurrency.toUpperCase()
  const value = typeof amount === "string" ? parseFloat(amount) : amount

  if (from === to) {
    return { display: formatPrice(value, from), note: null }
  }

  return {
    display: formatConvertedPrice(value, from, to),
    note: `Charged ${formatPrice(value, from)}`,
  }
}
