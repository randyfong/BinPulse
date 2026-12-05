import type {
  BinType,
  CityId,
  ClassificationResult,
  RuleEntry,
} from "@binpulse/shared";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:3001";

export interface ClassifyRequest {
  city: CityId;
  text?: string;
  imageBase64?: string;
  mimeType?: string;
}

export interface ClassifyResponse {
  city: CityId;
  classification: ClassificationResult;
  bin: BinType;
  prep_step: string;
  matched_rule: RuleEntry | null;
  needs_confirmation: boolean;
  uncertainty_prompt?: string;
  candidates: RuleEntry[];
}

export interface RulesResponse {
  city: CityId;
  rules: RuleEntry[];
}

export const CITY_META: Record<
  CityId,
  { label: string; grounding: string; shortName: string }
> = {
  "sf-ca": {
    label: "San Francisco, CA",
    grounding: "Grounded in Recology SF",
    shortName: "San Francisco",
  },
  "berlin-de": {
    label: "Berlin, DE",
    grounding: "Grounded in BSR Berlin",
    shortName: "Berlin",
  },
  "nyc-ny": {
    label: "New York, NY",
    grounding: "Grounded in DSNY NYC",
    shortName: "New York",
  },
};

export async function fetchRulesForCity(city: CityId): Promise<RuleEntry[]> {
  const res = await fetch(`${API_BASE_URL}/api/rules?city=${city}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Failed to fetch rules (${res.status})`);
  }

  const data = (await res.json()) as RulesResponse;
  return data.rules;
}

export async function classifyItemRequest(
  payload: ClassifyRequest
): Promise<ClassifyResponse> {
  const res = await fetch(`${API_BASE_URL}/api/classify`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Classification failed (${res.status})`);
  }

  return (await res.json()) as ClassifyResponse;
}
