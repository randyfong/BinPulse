import { z } from "zod";
import { BIN_TYPES, CITY_IDS, MATERIAL_TYPES } from "./types.js";

export const MaterialTypeSchema = z.enum(MATERIAL_TYPES);

export const BinTypeSchema = z.enum(BIN_TYPES);

export const CityIdSchema = z.enum(CITY_IDS);

export const ClassificationResultSchema = z.object({
  item_guess: z.string().min(1),
  material: MaterialTypeSchema,
  confidence: z.number().min(0).max(1),
  ambiguity_flags: z.array(z.string()),
  suggested_tags: z.array(z.string()),
});

export const RuleEntrySchema = z.object({
  id: z.string().min(1),
  item_tags: z.array(z.string().min(1)).min(1),
  material: MaterialTypeSchema,
  bin: BinTypeSchema,
  prep_step: z.string().min(1),
  uncertainty_prompt: z.string().min(1).optional(),
  official_ref: z.string().min(1),
  official_url: z.string().url(),
});

export const RulebookSchema = z.array(RuleEntrySchema).min(1);
