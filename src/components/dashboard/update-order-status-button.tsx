"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateOrderItemStatus } from "@/app/dashboard/orders/actions";
import { toast } from "sonner";

const STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

interface UpdateOrderStatusButtonProps {
  orderItemId: string;
  currentStatus: string;
}

export function UpdateOrderStatusButton({ orderItemId, currentStatus }: UpdateOrderStatusButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleChange = async (newStatus: string) => {
    setLoading(true);
    try {
      await updateOrderItemStatus(orderItemId, newStatus);
      toast.success(`Status updated to ${newStatus}`);
    } catch {
      toast.error("Failed to update status");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Select defaultValue={currentStatus} onValueChange={handleChange} disabled={loading}>
      <SelectTrigger className="w-36 h-8 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUSES.map((s) => (
          <SelectItem key={s} value={s} className="text-xs capitalize">
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
