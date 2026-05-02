"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { MoreHorizontal, Pencil, Eye, EyeOff, Trash2 } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { toggleProductActive, deleteProduct } from "../_actions/product-actions"

interface Props {
  productId: string
  isActive: boolean
}

export function ProductActionsMenu({ productId, isActive }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleToggle() {
    startTransition(async () => {
      try {
        await toggleProductActive(productId, !isActive)
        toast.success(isActive ? "Product deactivated" : "Product activated")
      } catch {
        toast.error("Failed to update product")
      }
    })
  }

  function handleDelete() {
    if (!confirm("Are you sure you want to delete this product?")) return
    startTransition(async () => {
      try {
        await deleteProduct(productId)
        toast.success("Product deleted")
      } catch {
        toast.error("Failed to delete product")
      }
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8" disabled={isPending}>
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => router.push(`/supplier/products/${productId}`)}>
          <Pencil className="mr-2 size-4" /> Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleToggle}>
          {isActive ? (
            <><EyeOff className="mr-2 size-4" /> Deactivate</>
          ) : (
            <><Eye className="mr-2 size-4" /> Activate</>
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive" onClick={handleDelete}>
          <Trash2 className="mr-2 size-4" /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}