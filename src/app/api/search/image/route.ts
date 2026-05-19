import { NextRequest, NextResponse } from "next/server"
import { embedImage, fileToBase64 } from "@/lib/embeddings"
import { searchByImage, ensureCollection } from "@/lib/qdrant"

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get("image")

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 })
    }

    const base64 = await fileToBase64(file)
    const mimeType = file.type || "image/jpeg"

    await ensureCollection()
    const vector = await embedImage(base64, mimeType)
    const results = await searchByImage(vector, { limit: 24 })

    return NextResponse.json({ results })
  } catch (err) {
    console.error("[image-search] error:", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Image search failed" },
      { status: 500 }
    )
  }
}
