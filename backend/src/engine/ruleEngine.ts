import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  type BinType,
  type CityId,
  CITY_IDS,
  type ClassificationResult,
  type RuleEntry,
  RulebookSchema,
} from "@binpulse/shared";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RULES_DIR = path.resolve(__dirname, "../../../data/rules");

export interface RuleEvaluationResult {
  bin: BinType;
  prep_step: string;
  matched_rule: RuleEntry | null;
  needs_confirmation: boolean;
  uncertainty_prompt?: string;
  candidates: RuleEntry[];
}

const rulebookCache = new Map<CityId, RuleEntry[]>();

export function getRulesForCity(city: CityId): RuleEntry[] {
  const cached = rulebookCache.get(city);
  if (cached) {
    return cached;
  }

  const filePath = path.join(RULES_DIR, `${city}.json`);
  const raw = readFileSync(filePath, "utf-8");
  const parsed = RulebookSchema.parse(JSON.parse(raw));
  rulebookCache.set(city, parsed);
  return parsed;
}

export function preloadAllRulebooks(): void {
  for (const city of CITY_IDS) {
    getRulesForCity(city);
  }
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function scoreRule(rule: RuleEntry, classification: ClassificationResult): number {
  let score = 0;
  const guess = normalize(classification.item_guess);
  const suggested = classification.suggested_tags.map(normalize);

  for (const rawTag of rule.item_tags) {
    const tag = normalize(rawTag);
    if (guess === tag) {
      score += 100;
    } else if (guess.includes(tag) || tag.includes(guess)) {
      score += 60;
    }

    for (const s of suggested) {
      if (s === tag) {
        score += 35;
      } else if (s.includes(tag) || tag.includes(s)) {
        score += 15;
      }
    }
  }

  if (rule.material === classification.material) {
    score += 25;
  }

  return score;
}

export function evaluateClassification(
  city: CityId,
  classification: ClassificationResult
): RuleEvaluationResult {
  const rules = getRulesForCity(city);

  const ranked = rules
    .map((rule) => ({
      rule,
      score: scoreRule(rule, classification),
    }))
    .sort((a, b) => b.score - a.score);

  const topMatch = ranked[0]?.score > 0 ? ranked[0].rule : null;
  const candidates = ranked
    .filter((entry) => entry.score > 0)
    .slice(0, 2)
    .map((entry) => entry.rule);

  // Fallback to first 2 rules if nothing scored above 0
  const fallbackCandidates =
    candidates.length > 0 ? candidates : rules.slice(0, 2);

  const needs_confirmation =
    classification.confidence < 0.75 ||
    classification.ambiguity_flags.length > 0;

  const uncertainty_prompt = needs_confirmation
    ? topMatch?.uncertainty_prompt ??
      `Please confirm what "${classification.item_guess}" is made of or whether it is clean.`
    : undefined;

  return {
    bin: topMatch?.bin ?? "trash",
    prep_step:
      topMatch?.prep_step ??
      "When in doubt, place the item in trash to avoid contaminating recycling or compost.",
    matched_rule: topMatch,
    needs_confirmation,
    ...(uncertainty_prompt ? { uncertainty_prompt } : {}),
    candidates: fallbackCandidates,
  };
}
