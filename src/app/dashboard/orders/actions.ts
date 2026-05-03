"use server";
import { db } from "@/db";
import { orderItem } from "@/dbs/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function updateOrderItemStatus(orderItemId: string, status: string) {
  await db
    .update(orderItem)
    .set({
      status: status as any,
      ...(status === "shipped" ? { shippedAt: new Date() } : {}),
      ...(status === "delivered" ? { deliveredAt: new Date() } : {}),
    })
    .where(eq(orderItem.id, orderItemId));

  revalidatePath("/dashboard/orders");
}
