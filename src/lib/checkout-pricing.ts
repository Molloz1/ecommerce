import {
  toStripeAmount,
  cartTotalStripeUnits,
  meetsStripeMinimum,
  roundMajorAmount,
} from "@/lib/currency"
import { estimateShipping, estimateTax } from "@/lib/cart-totals"

export type CheckoutCartItem = {
  quantity: number
  unitPrice: string | null
  price: string | null
  productName: string | null
}

/** Use live product price (not stale cart snapshot). */
export function itemUnitPrice(item: CheckoutCartItem): string {
  return item.price ?? item.unitPrice ?? "0"
}

export function buildStripeLineItems(
  items: CheckoutCartItem[],
  storeCurrency: string
) {
  const currency = storeCurrency.toLowerCase()

  const subtotal = items.reduce(
    (sum, item) =>
      sum + parseFloat(itemUnitPrice(item)) * item.quantity,
    0
  )

  const shipping = roundMajorAmount(
    estimateShipping(subtotal, currency),
    currency
  )
  const tax = roundMajorAmount(estimateTax(subtotal), currency)

  const productLines = items.map((item) => ({
    price_data: {
      currency,
      unit_amount: toStripeAmount(itemUnitPrice(item), currency),
      product_data: {
        name: item.productName ?? "Product",
      },
    },
    quantity: item.quantity,
  }))

  const lineItems = [...productLines]

  if (shipping > 0) {
    lineItems.push({
      price_data: {
        currency,
        unit_amount: toStripeAmount(String(shipping), currency),
        product_data: { name: "Shipping" },
      },
      quantity: 1,
    })
  }

  if (tax > 0) {
    lineItems.push({
      price_data: {
        currency,
        unit_amount: toStripeAmount(String(tax), currency),
        product_data: { name: "Tax" },
      },
      quantity: 1,
    })
  }

  const totalStripeUnits = cartTotalStripeUnits(
    lineItems.map((li) => ({
      unitAmount: li.price_data.unit_amount,
      quantity: li.quantity,
    }))
  )

  return {
    lineItems,
    subtotal,
    shipping,
    tax,
    total: subtotal + shipping + tax,
    totalStripeUnits,
    meetsMinimum: meetsStripeMinimum(totalStripeUnits, currency),
  }
}
