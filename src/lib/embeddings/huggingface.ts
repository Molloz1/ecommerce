import { HF_IMAGE_CAPTION_MODEL, HF_TEXT_MODEL } from "./config"

function hfHeaders(): HeadersInit {
  const headers: HeadersInit = { "Content-Type": "application/json" }
  if (process.env.HF_TOKEN) {
    headers.Authorization = `Bearer ${process.env.HF_TOKEN}`
  }
  return headers
}

function meanPool(vectors: number[][]): number[] {
  if (!vectors.length) return []
  if (!Array.isArray(vectors[0])) {
    return vectors as unknown as number[]
  }
  const dim = vectors[0].length
  const sum = new Array(dim).fill(0)
  for (const v of vectors) {
    for (let i = 0; i < dim; i++) sum[i] += v[i]
  }
  return sum.map((x) => x / vectors.length)
}

async function hfRequest<T>(model: string, body: object): Promise<T> {
  const res = await fetch(
    `https://api-inference.huggingface.co/models/${model}`,
    {
      method: "POST",
      headers: hfHeaders(),
      body: JSON.stringify(body),
    }
  )

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Hugging Face (${model}): ${res.status} ${text.slice(0, 200)}`)
  }

  return res.json() as Promise<T>
}

/** Free text embeddings via Hugging Face Inference API. */
export async function hfEmbedText(text: string): Promise<number[]> {
  const data = await hfRequest<number[] | number[][]>(HF_TEXT_MODEL, {
    inputs: text.slice(0, 2000),
    options: { wait_for_model: true },
  })

  if (Array.isArray(data) && Array.isArray(data[0])) {
    return meanPool(data as number[][])
  }
  return data as number[]
}

/** Caption an image, then embed the caption (no OpenAI vision). */
export async function hfEmbedImage(
  imageData: string,
  mimeType: string = "image/jpeg"
): Promise<number[]> {
  const isUrl = imageData.startsWith("http")
  const inputs = isUrl
    ? imageData
    : `data:${mimeType};base64,${imageData}`

  const caption = await hfRequest<{ generated_text?: string }[] | { generated_text?: string }>(
    HF_IMAGE_CAPTION_MODEL,
    { inputs, options: { wait_for_model: true } }
  )

  const text =
    (Array.isArray(caption) ? caption[0]?.generated_text : caption?.generated_text) ??
    "product image"

  return hfEmbedText(text)
}
