import { embedProduct, embedImage } from "@/lib/embeddings"
import { upsertProduct, ensureCollection, type ProductPayload } from "@/lib/qdrant"

/** Index (or re-index) a product in Qdrant for semantic + image search. */
export async function indexProductInQdrant(product: {
  id: string
  name: string
  description: string | null
  price: string
  category: string | null
  thumbnailUrl: string | null
  images: string[] | null
  rating?: number | null
}) {
  const imageUrl = product.thumbnailUrl ?? product.images?.[0] ?? null
  const description = product.description ?? product.name

  const payload: ProductPayload = {
    id: product.id,
    name: product.name,
    description,
    price: parseFloat(product.price || "0"),
    category: product.category ?? "other",
    imageUrl: imageUrl ?? "",
    rating: product.rating ?? undefined,
  }

  await ensureCollection()

  const [textVec, imageVec] = await Promise.all([
    embedProduct(product.name, description),
    imageUrl
      ? embedImage(imageUrl)
      : embedProduct(product.name, description),
  ])

  await upsertProduct(payload, textVec, imageVec)
}

export async function removeProductFromQdrant(productId: string) {
  const { qdrant, COLLECTION_NAME, hashId } = await import("@/lib/qdrant")

  try {
    await qdrant.delete(COLLECTION_NAME, {
      wait: true,
      points: [hashId(productId)],
    })
  } catch {
    // Collection may not exist yet
  }
}
