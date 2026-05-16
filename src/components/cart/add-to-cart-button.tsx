"use client";

import { useState } from "react";
import { ShoppingCart, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addToCart } from "@/app/cart/actions";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AddToCartButtonProps {
  productId: string;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline" | "secondary";
}

export function AddToCartButton({
  productId,
  disabled,
  className,
  size = "default",
  variant = "default",
}: AddToCartButtonProps) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (loading || disabled) return;

    setLoading(true);
    try {
      await addToCart(productId);
      setAdded(true);
      toast.success("Added to cart");
      setTimeout(() => setAdded(false), 2000);
    } catch (err: any) {
      toast.error(err.message ?? "Failed to add to cart");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      size={size}
      variant={variant}
      className={cn(className)}
      disabled={disabled || loading}
      onClick={handleClick}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin" />
      ) : added ? (
        <Check className="size-4 text-green-500" />
      ) : (
        <ShoppingCart className="size-4" />
      )}
      {size !== "sm" && (
        <span className="ml-2">{disabled ? "Out of Stock" : added ? "Added!" : "Add to Cart"}</span>
      )}
    </Button>
  );
}
