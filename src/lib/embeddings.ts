import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/** Embed a text string → float32 vector */
export async function embedText(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text.slice(0, 8000), // model token limit guard
  });
  return response.data[0].embedding;
}

/** Embed a product's name + description together */
export async function embedProduct(name: string, description: string): Promise<number[]> {
  return embedText(`${name}. ${description}`);
}

/**
 * Embed an image for reverse-image search.
 * We use GPT-4o Vision to generate a rich text description of the image,
 * then embed that description — so both image and text queries land in the
 * same semantic space without a separate CLIP model.
 *
 * @param imageData - base64-encoded image OR a public URL
 * @param mimeType  - e.g. "image/jpeg", "image/png"
 */
export async function embedImage(
  imageData: string,
  mimeType: string = "image/jpeg"
): Promise<number[]> {
  const isUrl = imageData.startsWith("http");

  const imageContent = isUrl
    ? { type: "image_url" as const, image_url: { url: imageData } }
    : {
        type: "image_url" as const,
        image_url: {
          url: `data:${mimeType};base64,${imageData}`,
        },
      };

  // Ask the vision model for a detailed product description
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
  });

  const description = vision.choices[0].message.content ?? "";
  return embedText(description);
}

/** Convert a ReadableStream / File / Blob to base64 */
export async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}