import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ClassificationResultSchema } from "@binpulse/shared";
import { classifyItem } from "../src/classifier.js";

// 1x1 transparent PNG in base64
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

describe("gemini-classifier", () => {
  it("rejects empty input", async () => {
    await assert.rejects(
      () => classifyItem({}),
      /requires either non-empty text or imageBase64/i
    );
  });

  it("rejects unsupported image mime types", async () => {
    await assert.rejects(
      () =>
        classifyItem({
          imageBase64: TINY_PNG_BASE64,
          mimeType: "image/gif",
        }),
      /(Unsupported image mimeType|GEMINI_API_KEY)/i
    );
  });

  it("returns valid ClassificationResult for text input", async (t) => {
    if (!process.env.GEMINI_API_KEY) {
      t.skip("GEMINI_API_KEY not set");
      return;
    }

    const result = await classifyItem({ text: "greasy pizza box" });
    const parsed = ClassificationResultSchema.safeParse(result);
    assert.equal(parsed.success, true, `Schema validation failed: ${JSON.stringify(parsed)}`);
    assert.ok(result.item_guess.length > 0);
    assert.ok(result.confidence >= 0 && result.confidence <= 1);
  });

  it("returns valid ClassificationResult for image input", async (t) => {
    if (!process.env.GEMINI_API_KEY) {
      t.skip("GEMINI_API_KEY not set");
      return;
    }

    const result = await classifyItem({
      imageBase64: TINY_PNG_BASE64,
      mimeType: "image/png",
    });
    const parsed = ClassificationResultSchema.safeParse(result);
    assert.equal(parsed.success, true, `Schema validation failed: ${JSON.stringify(parsed)}`);
  });
});
