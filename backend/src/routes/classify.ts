import { Router, type Request, type Response } from "express";
import { CityIdSchema } from "@binpulse/shared";
import { classifyItem } from "@binpulse/gemini-classifier";
import { evaluateClassification } from "../engine/ruleEngine.js";

export const classifyRouter = Router();

classifyRouter.post("/", async (req: Request, res: Response) => {
  const { city, text, imageBase64, mimeType } = req.body ?? {};

  const parsedCity = CityIdSchema.safeParse(city);
  if (!parsedCity.success) {
    res.status(400).json({
      error: "Invalid or missing 'city' field.",
      allowed_cities: CityIdSchema.options,
    });
    return;
  }

  const hasText = typeof text === "string" && text.trim().length > 0;
  const hasImage = typeof imageBase64 === "string" && imageBase64.length > 0;

  if (!hasText && !hasImage) {
    res.status(400).json({
      error: "Provide at least one of 'text' or 'imageBase64'.",
    });
    return;
  }

  try {
    const classification = await classifyItem({
      text: hasText ? text.trim() : undefined,
      imageBase64: hasImage ? imageBase64 : undefined,
      mimeType: typeof mimeType === "string" ? mimeType : undefined,
    });

    const evaluation = evaluateClassification(parsedCity.data, classification);

    res.json({
      city: parsedCity.data,
      classification,
      ...evaluation,
    });
  } catch (err) {
    console.error("Classification error:", err);
    if (err instanceof Error && err.cause) {
      console.error("Classification error cause:", err.cause);
    }
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : "Failed to classify item.",
    });
  }
});
