import OpenAI from "openai"

function getClient() {
  const key = process.env.OPENAI_API_KEY
  if (!key) throw new Error("OPENAI_API_KEY is not set")
  return new OpenAI({ apiKey: key })
}

export async function openaiEmbedText(text: string): Promise<number[]> {
  const openai = getClient()
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text.slice(0, 8000),
  })
  return response.data[0].embedding
}

export async function openaiEmbedImage(
  imageData: string,
  mimeType: string = "image/jpeg"
): Promise<number[]> {
  const openai = getClient()
  const isUrl = imageData.startsWith("http")

  const imageContent = isUrl
    ? { type: "image_url" as const, image_url: { url: imageData } }
    : {
        type: "image_url" as const,
        image_url: { url: `data:${mimeType};base64,${imageData}` },
      }

  const vision = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 300,
    messages: [
      {
        role: "user",
        content: [
          imageContent,
          {
            type: "text",
            text: `Describe this product image in detail for a shopping search engine.
Include: object type, colors, materials, style, key features, and likely use case.
Be concise but thorough — 3-5 sentences.`,
          },
        ],
      },
    ],
  })

  const description = vision.choices[0].message.content ?? ""
  return openaiEmbedText(description)
}
