export const MATERIAL_TYPES = [
  "paper",
  "cardboard",
  "plastic_rigid",
  "plastic_film",
  "metal",
  "glass",
  "organic",
  "mixed",
] as const;

export type MaterialType = (typeof MATERIAL_TYPES)[number];

export const BIN_TYPES = ["recycle", "compost", "trash"] as const;

export type BinType = (typeof BIN_TYPES)[number];

export const CITY_IDS = ["sf-ca", "berlin-de", "nyc-ny"] as const;

export type CityId = (typeof CITY_IDS)[number];

export interface ClassificationResult {
  item_guess: string;
  material: MaterialType;
  confidence: number;
  ambiguity_flags: string[];
  suggested_tags: string[];
}

export interface RuleEntry {
  id: string;
  item_tags: string[];
  material: MaterialType;
  bin: BinType;
  prep_step: string;
  uncertainty_prompt?: string;
  official_ref: string;
  official_url: string;
}
