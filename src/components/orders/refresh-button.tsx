"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"

export function RefreshButton() {
  const router = useRouter()
  const [spinning, setSpinning] = useState(false)

  const handleRefresh = () => {
    setSpinning(true)
    router.refresh()
    // Stop spinner after half a second so the user gets visual feedback
    setTimeout(() => setSpinning(false), 600)
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleRefresh}
      className="gap-1.5"
    >
      <RefreshCw className={`size-3.5 ${spinning ? "animate-spin" : ""}`} />
      Refresh status
    </Button>
  )
}
