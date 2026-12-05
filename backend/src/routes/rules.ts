import { Router, type Request, type Response } from "express";
import { CityIdSchema } from "@binpulse/shared";
import { getRulesForCity } from "../engine/ruleEngine.js";

export const rulesRouter = Router();

rulesRouter.get("/", (req: Request, res: Response) => {
  const cityParam = req.query.city;
  const parsed = CityIdSchema.safeParse(cityParam);

  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid or missing 'city' query parameter.",
      allowed_cities: CityIdSchema.options,
    });
    return;
  }

  try {
    const rules = getRulesForCity(parsed.data);
    res.json({
      city: parsed.data,
      rules,
    });
  } catch (err) {
    console.error("Failed to load rules:", err);
    res.status(500).json({ error: "Failed to load municipal rules." });
  }
});
