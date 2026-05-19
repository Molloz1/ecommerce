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
    .select({
      data: productImage.data,
      mimeType: productImage.mimeType,
    })
    .from(productImage)
    .where(eq(productImage.id, id))
    .limit(1)

  if (!image) {
    return new NextResponse("Not found", { status: 404 })
  }

  const buffer = Buffer.from(image.data, "base64")

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
