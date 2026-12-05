import "dotenv/config";
import { GoogleGenAI, Type, type Part, type Schema } from "@google/genai";
import {
  ClassificationResultSchema,
  MATERIAL_TYPES,
  type ClassificationResult,
} from "@binpulse/shared";
import { SYSTEM_PROMPT, buildUserPrompt } from "./prompts.js";

export interface ClassifyInput {
  text?: string;
  imageBase64?: string;
  mimeType?: string;
}

const SUPPORTED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const CLASSIFICATION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    item_guess: {
      type: Type.STRING,
      description: "Concise common name of the waste item.",
    },
    material: {
      type: Type.STRING,
      enum: [...MATERIAL_TYPES],
      description: "Primary material category of the item.",
    },
    confidence: {
      type: Type.NUMBER,
      description: "Confidence score between 0.0 and 1.0.",
    },
    ambiguity_flags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Short flags describing any uncertainties or ambiguities.",
    },
    suggested_tags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "2 to 5 lowercase keyword tags for municipal rule matching.",
    },
  },
  required: [
    "item_guess",
    "material",
    "confidence",
    "ambiguity_flags",
    "suggested_tags",
  ],
};

function stripDataUrlPrefix(base64: string): string {
  const commaIdx = base64.indexOf(",");
  if (base64.startsWith("data:") && commaIdx !== -1) {
    return base64.slice(commaIdx + 1);
  }
  return base64;
}

export async function classifyItem(
  input: ClassifyInput
): Promise<ClassificationResult> {
  const hasText = typeof input.text === "string" && input.text.trim().length > 0;
  const hasImage =
    typeof input.imageBase64 === "string" && input.imageBase64.trim().length > 0;

  if (!hasText && !hasImage) {
    throw new Error("classifyItem requires either non-empty text or imageBase64.");
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set.");
  }

  const parts: Part[] = [{ text: buildUserPrompt(input.text) }];

  if (hasImage && input.imageBase64) {
    const mimeType = input.mimeType ?? "image/jpeg";
    if (!SUPPORTED_IMAGE_MIME_TYPES.has(mimeType)) {
      throw new Error(
        `Unsupported image mimeType "${mimeType}". Supported: image/jpeg, image/png, image/webp.`
      );
    }

    parts.push({
      inlineData: {
        mimeType,
        data: stripDataUrlPrefix(input.imageBase64.trim()),
      },
    });
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const response = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: CLASSIFICATION_RESPONSE_SCHEMA,
      temperature: 0.1,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(rawText);
  return ClassificationResultSchema.parse(parsed);
}
