import { NextRequest, NextResponse } from "next/server";
import { embedImage, fileToBase64 } from "@/lib/embeddings";
import { searchByImage, ensureCollection } from "@/lib/qdrant";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("image");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "No image provided" },
        { status: 400 }
      );
    }

    // Use the fileToBase64 helper already in embeddings.ts
    const base64 = await fileToBase64(file);
    const mimeType = file.type || "image/jpeg";

    // embedImage: vision → description → embedding (all in embeddings.ts)
    await ensureCollection();
    const vector = await embedImage(base64, mimeType);

    // Search the image vector space, not text
    const results = await searchByImage(vector, { limit: 24 });

    return NextResponse.json({ results });
  } catch (err) {
    console.error("[image-search] error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Image search failed" },
      { status: 500 }
    );
  }
}