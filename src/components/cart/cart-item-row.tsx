"use client";

import { useState } from "react";
import { Minus, Plus, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { removeFromCart, updateCartItemQuantity } from "@/app/cart/actions";
import { toast } from "sonner";
import Link from "next/link";
import { formatUserPriceWithNote } from "@/lib/display-currency";

interface CartItemRowProps {
  currency?: string;
  viewerCurrency?: string;
  item: {
    id: string;
    quantity: number;
    unitPrice: string | null;
    productId: string;
    productName: string | null;
    thumbnailUrl: string | null;
    stock: number | null;
    price: string | null;
  };
}

export function CartItemRow({
  item,
  currency = "USD",
  viewerCurrency = currency,
}: CartItemRowProps) {
  const [loading, setLoading] = useState(false);
  const price = parseFloat(item.unitPrice ?? item.price ?? "0");
  const unit = formatUserPriceWithNote(price, currency, viewerCurrency);
  const line = formatUserPriceWithNote(price * item.quantity, currency, viewerCurrency);

  const update = async (newQty: number) => {
    setLoading(true);
    try {
      await updateCartItemQuantity(item.id, newQty);
    } catch {
      toast.error("Failed to update quantity");
    } finally {
      setLoading(false);
    }
  };

  const remove = async () => {
    setLoading(true);
    try {
      await removeFromCart(item.id);
      toast.success("Removed from cart");
    } catch {
      toast.error("Failed to remove item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-border">
      <CardContent className="p-4">
        <div className="flex gap-4">
          {/* Image */}
          <Link href={`/marketplace/${item.productId}`} className="flex-shrink-0">
            <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted">
              {item.thumbnailUrl ? (
                <img src={item.thumbnailUrl} alt={item.productName ?? ""} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-muted" />
              )}
            </div>
          </Link>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <Link href={`/marketplace/${item.productId}`}>
              <p className="font-medium text-sm hover:text-primary transition-colors line-clamp-2">
                {item.productName}
              </p>
            </Link>
            <p className="text-sm text-muted-foreground mt-0.5">
              {unit.display} each
              {unit.note && (
                <span className="block text-[10px]">{unit.note}</span>
              )}
            </p>

            <div className="flex items-center justify-between mt-3">
              {/* Quantity controls */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7"
                  onClick={() => update(item.quantity - 1)}
                  disabled={loading}
                >
                  {loading ? <Loader2 className="size-3 animate-spin" /> : <Minus className="size-3" />}
                </Button>
                <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-7"
                  onClick={() => update(item.quantity + 1)}
                  disabled={loading || item.quantity >= (item.stock ?? 99)}
                >
                  <Plus className="size-3" />
                </Button>
              </div>

              {/* Total + remove */}
              <div className="flex items-center gap-3">
                <span className="font-semibold text-sm text-right">
                  {line.display}
                  {line.note && (
                    <span className="block text-[10px] font-normal text-muted-foreground">
                      {line.note}
                    </span>
                  )}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 text-muted-foreground hover:text-destructive"
                  onClick={remove}
                  disabled={loading}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
