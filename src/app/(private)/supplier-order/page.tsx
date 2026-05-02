// import { redirect } from "next/navigation"
// import { headers } from "next/headers"
// import { auth } from "@/lib/auth"
// import { db } from "@/db"
// import { supplier } from "@/dbs/schema/suppliers"
// import { order, orderItem } from "@/dbs/schema/orders"
// import { product } from "@/dbs/schema/products"
// import { buyer } from "@/dbs/schema/buyers"
// import { user } from "@/dbs/schema/auth-schema"
// import { eq, desc, inArray } from "drizzle-orm"
// import { Badge } from "@/components/ui/badge"
// import { Separator } from "@/components/ui/separator"
// import { Package } from "lucide-react"
// import { format } from "date-fns"
// import { cn } from "@/lib/utils"
// import type { OrderStatus } from "@/types/onboarding"
// import { UpdateOrderItemStatus } from "./_components/update-order-item-status"

// const STATUS_STYLES: Record<OrderStatus, string> = {
//   pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
//   confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
//   processing: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
//   shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
//   delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
//   cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
//   refunded: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
// }

// export default async function SupplierOrdersPage() {
//   const session = await auth.api.getSession({ headers: await headers() })
//   if (!session) redirect("/signin")

//   const [supplierRecord] = await db
//     .select()
//     .from(supplier)
//     .where(eq(supplier.userId, session.user.id))
//     .limit(1)

//   if (!supplierRecord) redirect("/onboarding")

//   // Get all products for this supplier
//   const supplierProducts = await db
//     .select({ id: product.id, name: product.name })
//     .from(product)
//     .where(eq(product.supplierId, supplierRecord.id))

//   const productIds = supplierProducts.map((p) => p.id)

//   if (productIds.length === 0) {
//     return (
//       <div className="container mx-auto px-4 py-16 max-w-3xl text-center">
//         <Package className="size-12 text-muted-foreground mx-auto mb-4" />
//         <h2 className="font-semibold mb-1">No products listed</h2>
//         <p className="text-sm text-muted-foreground">Add products to start receiving orders</p>
//       </div>
//     )
//   }

//   // Get order items for this supplier's products
//   const items = await db
//     .select({
//       itemId: orderItem.id,
//       orderId: orderItem.orderId,
//       productId: orderItem.productId,
//       quantity: orderItem.quantity,
//       totalPrice: orderItem.totalPrice,
//       itemStatus: orderItem.status,
//       trackingNumber: orderItem.trackingNumber,
//       shippedAt: orderItem.shippedAt,
//       deliveredAt: orderItem.deliveredAt,
//       productName: product.name,
//       orderStatus: order.status,
//       orderCreatedAt: order.createdAt,
//       buyerName: user.name,
//       buyerEmail: user.email,
//     })
//     .from(orderItem)
//     .leftJoin(order, eq(orderItem.orderId, order.id))
//     .leftJoin(product, eq(orderItem.productId, product.id))
//     .leftJoin(buyer, eq(order.buyerId, buyer.id))
//     .leftJoin(user, eq(buyer.userId, user.id))
//     .where(inArray(orderItem.productId, productIds))
//     .orderBy(desc(order.createdAt))

//   return (
//     <div className="container mx-auto px-4 py-8 max-w-4xl">
//       <div className="mb-8">
//         <h1 className="text-2xl font-bold">Orders</h1>
//         <p className="text-sm text-muted-foreground">{items.length} order items</p>
//       </div>

//       {items.length === 0 ? (
//         <div className="text-center py-16 border rounded-xl bg-muted/20">
//           <Package className="size-12 text-muted-foreground mx-auto mb-4" />
//           <p className="font-semibold mb-1">No orders yet</p>
//           <p className="text-sm text-muted-foreground">Orders will appear here when customers purchase your products</p>
//         </div>
//       ) : (
//         <div className="space-y-3">
//           {items.map((item) => (
//             <div key={item.itemId} className="border rounded-xl bg-card p-4">
//               <div className="flex items-start justify-between gap-4 mb-3">
//                 <div>
//                   <div className="flex items-center gap-2 mb-1">
//                     <span className="font-mono text-xs text-muted-foreground">
//                       Order #{item.orderId?.slice(0, 8).toUpperCase()}
//                     </span>
//                     <Badge
//                       variant="outline"
//                       className={cn("text-xs capitalize border-0", STATUS_STYLES[item.orderStatus as OrderStatus])}
//                     >
//                       {item.orderStatus}
//                     </Badge>
//                   </div>
//                   <p className="text-sm font-medium">{item.productName}</p>
//                   <p className="text-xs text-muted-foreground">
//                     Qty: {item.quantity} · ${parseFloat(item.totalPrice).toFixed(2)}
//                   </p>
//                 </div>
//                 <div className="text-right text-xs text-muted-foreground shrink-0">
//                   <p>{item.buyerName}</p>
//                   <p>{item.buyerEmail}</p>
//                   {item.orderCreatedAt && (
//                     <p>{format(new Date(item.orderCreatedAt), "MMM d, yyyy")}</p>
//                   )}
//                 </div>
//               </div>

//               <Separator className="my-3" />

//               <UpdateOrderItemStatus
//                 itemId={item.itemId}
//                 currentStatus={(item.itemStatus ?? "pending") as OrderStatus}
//                 trackingNumber={item.trackingNumber}
//               />
//             </div>
//           ))}
//         </div>
//       )}
//     </div>
//   )
// }