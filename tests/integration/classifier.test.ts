import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { ClassificationResultSchema } from "@binpulse/shared";
import { classifyItem } from "../../gemini-classifier/src/classifier.js";
import { buildUserPrompt, SYSTEM_PROMPT } from "../../gemini-classifier/src/prompts.js";
import { evaluateClassification } from "../../backend/src/engine/ruleEngine.js";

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

  it(
    "classifies an ambiguous item with ambiguity_flags",
    { skip: !hasApiKey },
    async () => {
      const result = await classifyItem({ text: "greasy pizza box" });
      const parsed = ClassificationResultSchema.parse(result);
      assert.ok(parsed.confidence >= 0 && parsed.confidence <= 1);
      assert.ok(Array.isArray(parsed.ambiguity_flags));
      assert.ok(parsed.suggested_tags.length >= 1);
    }
  );

  it(
    "classifies a plastic film item",
    { skip: !hasApiKey },
    async () => {
      const result = await classifyItem({ text: "plastic grocery bag" });
      const parsed = ClassificationResultSchema.parse(result);
      assert.equal(parsed.material, "plastic_film");
      assert.ok(parsed.confidence >= 0 && parsed.confidence <= 1);
    }
  );

  it(
    "classifies an imageBase64 input",
    { skip: !hasApiKey },
    async () => {
      // 1x1 transparent PNG
      const tinyPngBase64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
      const result = await classifyItem({
        text: "clear plastic water bottle",
        imageBase64: tinyPngBase64,
        mimeType: "image/png",
      });
      const parsed = ClassificationResultSchema.parse(result);
      assert.ok(parsed.confidence >= 0 && parsed.confidence <= 1);
      assert.ok(Array.isArray(parsed.suggested_tags));
    }
  );

  it(
    "classifies generated aluminum-soda-can.jpg without text",
    { skip: !hasApiKey },
    async () => {
      const img = readFileSync(
        resolve("tests/fixtures/aluminum-soda-can.jpg")
      ).toString("base64");
      const result = await classifyItem({
        imageBase64: img,
        mimeType: "image/jpeg",
      });
      const parsed = ClassificationResultSchema.parse(result);
      assert.equal(parsed.material, "metal");
      assert.ok(parsed.confidence >= 0.7);
    }
  );

  it(
    "classifies generated greasy-pizza-box.jpg without text",
    { skip: !hasApiKey },
    async () => {
      const img = readFileSync(
        resolve("tests/fixtures/greasy-pizza-box.jpg")
      ).toString("base64");
      const result = await classifyItem({
        imageBase64: img,
        mimeType: "image/jpeg",
      });
      const parsed = ClassificationResultSchema.parse(result);
      assert.ok(
        parsed.material === "cardboard" ||
          parsed.material === "paper" ||
          parsed.material === "organic",
        `Expected cardboard, paper, or organic, got ${parsed.material}`
      );
      assert.ok(parsed.confidence >= 0 && parsed.confidence <= 1);
    }
  );

  it(
    "classifies generated plastic-grocery-bag.jpg without text",
    { skip: !hasApiKey },
    async () => {
      const img = readFileSync(
        resolve("tests/fixtures/plastic-grocery-bag.jpg")
      ).toString("base64");
      const result = await classifyItem({
        imageBase64: img,
        mimeType: "image/jpeg",
      });
      const parsed = ClassificationResultSchema.parse(result);
      assert.equal(parsed.material, "plastic_film");
      assert.ok(parsed.confidence >= 0.7);
    }
  );
});

describe("end-to-end bin classification (recycling, compost, trash)", () => {
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY?.trim());

  it(
    "classifies aluminum soda can into recycle bin (sf-ca)",
    { skip: !hasApiKey },
    async () => {
      const classification = await classifyItem({ text: "aluminum soda can" });
      const decision = evaluateClassification("sf-ca", classification);
      assert.equal(decision.bin, "recycle");
    }
  );

  it(
    "classifies banana peel into compost bin (sf-ca)",
    { skip: !hasApiKey },
    async () => {
      const classification = await classifyItem({ text: "banana peel" });
      const decision = evaluateClassification("sf-ca", classification);
      assert.equal(decision.bin, "compost");
    }
  );

  it(
    "classifies plastic grocery bag into trash bin (sf-ca)",
    { skip: !hasApiKey },
    async () => {
      const classification = await classifyItem({
        text: "plastic grocery bag",
      });
      const decision = evaluateClassification("sf-ca", classification);
      assert.equal(decision.bin, "trash");
    }
  );
});

describe("end-to-end bin classification using image input", () => {
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const loadFixture = (name: string) =>
    readFileSync(resolve("tests/fixtures", name)).toString("base64");

  it(
    "classifies aluminum-soda-can.jpg into recycle bin (sf-ca)",
    { skip: !hasApiKey },
    async () => {
      const classification = await classifyItem({
        imageBase64: loadFixture("aluminum-soda-can.jpg"),
        mimeType: "image/jpeg",
      });
      const decision = evaluateClassification("sf-ca", classification);
      assert.equal(decision.bin, "recycle");
    }
  );

  it(
    "classifies banana-peel.jpg into compost bin (sf-ca)",
    { skip: !hasApiKey },
    async () => {
      const classification = await classifyItem({
        imageBase64: loadFixture("banana-peel.jpg"),
        mimeType: "image/jpeg",
      });
      assert.equal(classification.material, "organic");
      const decision = evaluateClassification("sf-ca", classification);
      assert.equal(decision.bin, "compost");
    }
  );

  it(
    "classifies plastic-grocery-bag.jpg into trash bin (sf-ca)",
    { skip: !hasApiKey },
    async () => {
      const classification = await classifyItem({
        imageBase64: loadFixture("plastic-grocery-bag.jpg"),
        mimeType: "image/jpeg",
      });
      const decision = evaluateClassification("sf-ca", classification);
      assert.equal(decision.bin, "trash");
    }
  );

  it(
    "evaluates greasy-pizza-box.jpg across cities (sf-ca, nyc-ny, berlin-de)",
    { skip: !hasApiKey },
    async () => {
      const classification = await classifyItem({
        imageBase64: loadFixture("greasy-pizza-box.jpg"),
        mimeType: "image/jpeg",
      });
      const parsed = ClassificationResultSchema.parse(classification);
      assert.ok(parsed.suggested_tags.length >= 1);

      for (const city of ["sf-ca", "nyc-ny", "berlin-de"] as const) {
        const decision = evaluateClassification(city, parsed);
        assert.ok(
          ["recycle", "compost", "trash"].includes(decision.bin),
          `Unexpected bin ${decision.bin} for ${city}`
        );
      }
    }
  );
});

describe("image stress & robustness tests", () => {
  const hasApiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const loadFixture = (name: string) =>
    readFileSync(resolve("tests/fixtures", name)).toString("base64");

  it(
    "handles conflicting text and image input without crashing",
    { skip: !hasApiKey },
    async () => {
      const classification = await classifyItem({
        text: "banana peel",
        imageBase64: loadFixture("aluminum-soda-can.jpg"),
        mimeType: "image/jpeg",
      });
      const parsed = ClassificationResultSchema.parse(classification);
      const decision = evaluateClassification("sf-ca", parsed);
      assert.ok(["recycle", "compost", "trash"].includes(decision.bin));
    }
  );

  it(
    "returns low confidence or ambiguity_flags for blank 1x1 PNG without text",
    { skip: !hasApiKey },
    async () => {
      const tinyPngBase64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
      const classification = await classifyItem({
        imageBase64: tinyPngBase64,
        mimeType: "image/png",
      });
      const parsed = ClassificationResultSchema.parse(classification);
      assert.ok(
        parsed.confidence <= 0.7 || parsed.ambiguity_flags.length > 0,
        `Expected low confidence or ambiguity_flags for blank image, got confidence=${parsed.confidence}`
      );
    }
  );

  it(
    "rejects malformed base64 image payload cleanly",
    { skip: !hasApiKey },
    async () => {
      await assert.rejects(() =>
        classifyItem({
          imageBase64: "not-valid-base64!!!",
          mimeType: "image/jpeg",
        })
      );
    }
  );
});
