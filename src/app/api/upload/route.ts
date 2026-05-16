import { NextRequest, NextResponse } from "next/server"
import { db } from "@/db"
import { productImage } from "@/dbs/schema"
import { auth } from "@/lib/auth"
import { headers } from "next/headers"

const MAX_SIZE_MB = 5
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]

export async function POST(req: NextRequest) {
  // Auth check — only signed-in users can upload
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null)

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const form = await req.formData()
    const file = form.get("file") as File | null

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    // Validate type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type. Allowed: ${ALLOWED_TYPES.join(", ")}` },
        { status: 400 }
      )
    }

    // Validate size
    const maxBytes = MAX_SIZE_MB * 1024 * 1024
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File too large. Max size: ${MAX_SIZE_MB}MB` },
        { status: 400 }
      )
    }

    // Convert to base64 and store in Postgres
    const bytes = await file.arrayBuffer()
    const base64 = Buffer.from(bytes).toString("base64")

    const [saved] = await db
      .insert(productImage)
      .values({
        data: base64,
        mimeType: file.type,
        originalName: file.name,
        size: file.size,
        // productId is null until the product form associates it after creation
      })
      .returning({ id: productImage.id })

    return NextResponse.json({
      id: saved.id,
      url: `/api/images/${saved.id}`,
    })
  } catch (err: any) {
    console.error("[upload] error:", err)
    return NextResponse.json(
      { error: "Upload failed" },
      { status: 500 }
    )
  }
}
