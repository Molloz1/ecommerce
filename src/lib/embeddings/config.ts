export type EmbeddingProvider = "openai" | "huggingface"

export const HF_TEXT_MODEL =
  process.env.HF_EMBED_MODEL ?? "sentence-transformers/all-MiniLM-L6-v2"
export const HF_IMAGE_CAPTION_MODEL =
  process.env.HF_CAPTION_MODEL ?? "Salesforce/blip-image-captioning-base"

export const OPENAI_VECTOR_SIZE = 1536
export const HF_VECTOR_SIZE = 384

export function getEmbeddingProvider(): EmbeddingProvider {
  const forced = process.env.EMBEDDING_PROVIDER?.toLowerCase()
  if (forced === "openai" && process.env.OPENAI_API_KEY) return "openai"
  if (forced === "huggingface") return "huggingface"
  if (process.env.OPENAI_API_KEY && forced !== "huggingface") return "openai"
  return "huggingface"
}

export function getVectorSize(): number {
  return getEmbeddingProvider() === "openai"
    ? OPENAI_VECTOR_SIZE
    : HF_VECTOR_SIZE
}

export function isEmbeddingsConfigured(): boolean {
  const provider = getEmbeddingProvider()
  if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY)
  return Boolean(process.env.HF_TOKEN) || true // HF works without token (rate-limited)
}
