import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ClassificationResultSchema } from "@binpulse/shared";
import { classifyItem } from "../../gemini-classifier/src/classifier.js";
import { buildUserPrompt, SYSTEM_PROMPT } from "../../gemini-classifier/src/prompts.js";

describe("prompts", () => {
  it("builds a text prompt when text is provided", () => {
    const prompt = buildUserPrompt("  greasy pizza box  ");
    assert.match(prompt, /greasy pizza box/);
  });

  it("builds an image prompt when text is omitted", () => {
    const prompt = buildUserPrompt();
    assert.match(prompt, /shown in this image/);
  });

  it("includes all material types in SYSTEM_PROMPT", () => {
    assert.match(SYSTEM_PROMPT, /plastic_rigid/);
    assert.match(SYSTEM_PROMPT, /plastic_film/);
    assert.match(SYSTEM_PROMPT, /organic/);
  });
});

describe("classifyItem validation", () => {
  it("throws when neither text nor imageBase64 is provided", async () => {
    await assert.rejects(() => classifyItem({}), /requires either/i);
  });

  it("throws on unsupported image mimeType", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "test-key";
    try {
      await assert.rejects(
        () =>
          classifyItem({
            imageBase64: "dGVzdA==",
            mimeType: "image/gif",
          }),
        /Unsupported image mimeType/i
      );
    } finally {
      if (prevKey === undefined) {
        delete process.env.GEMINI_API_KEY;
      } else {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });
});

describe("classifyItem integration", () => {
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY?.trim());

  it(
    "classifies a text item into a valid ClassificationResult",
    { skip: !hasApiKey },
    async () => {
      const result = await classifyItem({ text: "aluminum soda can" });
      const parsed = ClassificationResultSchema.parse(result);
      assert.equal(parsed.material, "metal");
      assert.ok(parsed.confidence >= 0 && parsed.confidence <= 1);
      assert.ok(Array.isArray(parsed.suggested_tags));
    }
  );
});
