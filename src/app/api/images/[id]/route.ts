import { NextRequest, NextResponse } from "next/server"
import { db } from "@/db"
import { productImage } from "@/dbs/schema"
import { eq } from "drizzle-orm"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const [image] = await db
    .select({ data: productImage.data, mimeType: productImage.mimeType })
    .from(productImage)
    .where(eq(productImage.id, id))
    .limit(1)

  if (!image) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 })
  }

  const buffer = Buffer.from(image.data, "base64")

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": image.mimeType,
      // Cache for 1 year — images are immutable (new upload = new ID)
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Length": buffer.length.toString(),
    },
  })
}
