import { getEmbeddingProvider } from "./config"
import { hfEmbedImage, hfEmbedText } from "./huggingface"
import { openaiEmbedImage, openaiEmbedText } from "./openai"

export {
  getEmbeddingProvider,
  getVectorSize,
  isEmbeddingsConfigured,
  HF_VECTOR_SIZE,
  OPENAI_VECTOR_SIZE,
} from "./config"

export async function embedText(text: string): Promise<number[]> {
  if (getEmbeddingProvider() === "openai") {
    return openaiEmbedText(text)
  }
  return hfEmbedText(text)
}

export async function embedProduct(
  name: string,
  description: string
): Promise<number[]> {
  return embedText(`${name}. ${description}`)
}

export async function embedImage(
  imageData: string,
  mimeType: string = "image/jpeg"
): Promise<number[]> {
  if (getEmbeddingProvider() === "openai") {
    return openaiEmbedImage(imageData, mimeType)
  }
  return hfEmbedImage(imageData, mimeType)
}

export async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ""
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}
