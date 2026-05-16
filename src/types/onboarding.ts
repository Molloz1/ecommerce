export type UserType = "buyer" | "supplier"

export type OnboardingStep = "role" | "organization" | "location" | "complete"

export interface OnboardingState {
  step: OnboardingStep
  userType: UserType | null
  organization: {
    name: string
    description: string
  }
  location: {
    city: string
    country: string
    currencyCode: string
    currencyName: string
  }
}

export interface Currency {
  code: string
  name: string
}

export const CURRENCIES: Currency[] = [
  { code: "UGX", name: "Ugandan Shilling" },
  { code: "USD", name: "US Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British Pound" },
  { code: "KES", name: "Kenyan Shilling" },
  { code: "TZS", name: "Tanzanian Shilling" },
  { code: "RWF", name: "Rwandan Franc" },
  { code: "ZAR", name: "South African Rand" },
  { code: "NGN", name: "Nigerian Naira" },
  { code: "GHS", name: "Ghanaian Cedi" },
  { code: "EGP", name: "Egyptian Pound" },
  { code: "MAD", name: "Moroccan Dirham" },
  { code: "XOF", name: "West African CFA Franc" },
  { code: "ETB", name: "Ethiopian Birr" },
  { code: "INR", name: "Indian Rupee" },
  { code: "AED", name: "UAE Dirham" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "CNY", name: "Chinese Yuan" },
  { code: "BRL", name: "Brazilian Real" },
]

export type ProductCategory =
  | "electronics"
  | "clothing"
  | "food"
  | "home"
  | "beauty"
  | "sports"
  | "books"
  | "toys"
  | "automotive"
  | "other"

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"

export type PaymentStatus =
  | "pending"
  | "processing"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "refunded"
  | "partially_refunded"

export interface Product {
  id: string
  supplierId: string
  name: string
  description?: string | null
  price: string
  compareAtPrice?: string | null
  stock: number
  sku?: string | null
  category?: ProductCategory | null
  tags?: string[] | null
  images?: string[] | null
  thumbnailUrl?: string | null
  isActive: boolean
  isFeatured: boolean
  rating: number
  totalReviews: number
  weight?: number | null
  createdAt: Date
  updatedAt?: Date | null
  supplier?: {
    storeName: string
    rating: number
    isVerified: boolean
  }
}

export interface CartItem {
  id: string
  cartId: string
  productId: string
  quantity: number
  unitPrice?: string | null
  product?: Product
}

export interface Cart {
  id: string
  buyerId: string
  couponCode?: string | null
  discountAmount: string
  items: CartItem[]
}

export interface OrderItem {
  id: string
  orderId: string
  productId: string
  quantity: number
  unitPrice: string
  totalPrice: string
  status?: OrderStatus | null
  trackingNumber?: string | null
  shippedAt?: Date | null
  deliveredAt?: Date | null
  productSnapshot?: {
    name: string
    sku?: string
    images?: string[]
    supplierId?: string
  } | null
  product?: Product
}

export interface Order {
  id: string
  buyerId: string
  status: OrderStatus
  totalAmount: string
  subtotal: string
  shippingCost?: string | null
  taxAmount?: string | null
  discountAmount?: string | null
  currency: string
  shippingAddress?: Record<string, string> | null
  notes?: string | null
  createdAt: Date
  items?: OrderItem[]
}

export interface Review {
  id: string
  buyerId: string
  productId: string
  rating: number
  comment?: string | null
  title?: string | null
  isVerifiedPurchase: boolean
  helpfulCount: number
  images?: string[] | null
  createdAt: Date
  buyer?: {
    user?: { name: string; image?: string | null }
  }
}

export interface Supplier {
  id: string
  userId: string
  storeName: string
  storeDescription?: string | null
  rating: number
  totalReviews: number
  stripeAccountStatus?: string | null
  businessName?: string | null
  country?: string | null
  currency: string
  isVerified: boolean
  isActive: boolean
  createdAt: Date
}