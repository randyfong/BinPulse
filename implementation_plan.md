# Implementation Plan: BinPulse — City Rules & Prep Explorer (UI 03)

This plan outlines the architecture and implementation steps to build **03 — City Rules & Prep Explorer**, powered by **Gemini Decision 1** for item/material classification and a **deterministic municipal rule engine** grounded in official city guides.

---

## 1. Modular City-Rule Schema (`src/data/rules/`)

Create a modular JSON rulebook per city so rules are 100% grounded in official municipal guides and never hallucinated by the model:

- `src/data/rules/sf-ca.json` — San Francisco (Recology SF / SF Environment)
- `src/data/rules/berlin-de.json` — Berlin (BSR / Wertstofftonne)
- `src/data/rules/nyc-ny.json` — New York City (DSNY)

**Schema per rule entry:**
```json
{
  "id": "sf-pizza-box",
  "item_tags": ["pizza box", "cardboard", "takeout box"],
  "material": "cardboard",
  "bin": "compost",
  "prep_step": "Tear off the clean, dry top lid to Recycle (Blue). Put the greasy base in Compost (Green).",
  "uncertainty_prompt": "Is the cardboard greasy or food-soiled?",
  "official_ref": "SF Environment / Recology SF #402",
  "official_url": "https://www.recology.com/recology-san-francisco/what-goes-where/"
}
```

---

## 2. Gemini Decision 1 Classification Pipeline (`src/lib/classifier.ts`)

Use a two-stage pipeline so Gemini handles **perception/classification** while the JSON rulebook handles **municipal policy**:

1. **Stage 1 — Gemini Decision 1 (Structured JSON Output):**
   - **Three Supported Input Modes:**
     - **Text Entry:** Debounced search query (e.g., `"greasy pizza box"`, `"coffee cup lid"`).
     - **Image Upload:** Drag-and-drop or file picker (`image/jpeg`, `image/png`, `image/webp`) sent as base64/multipart.
     - **Laptop Webcam:** Live browser stream via `navigator.mediaDevices.getUserMedia` with 1-click snapshot capture.
   - **Model Output (Strict Schema):**
     - `item_guess`: string (normalized item name)
     - `material`: `"paper" | "cardboard" | "plastic_rigid" | "plastic_film" | "metal" | "glass" | "organic" | "mixed"`
     - `confidence`: number (`0.0` – `1.0`)
     - `ambiguity_flags`: string[] (e.g., `["needs_grease_check", "needs_rinse_check"]`)
     - `suggested_tags`: string[]
2. **Stage 2 — Deterministic City-Rule Matcher (`src/lib/ruleEngine.ts`):**
   - Matches `item_guess`, `material`, and `suggested_tags` against the active city's JSON rulebook (`sf-ca`, `berlin-de`, `nyc-ny`).
   - **Confidence Threshold & Guardrails:** If `confidence < 0.75` or `ambiguity_flags` is non-empty (e.g., webcam glare, closed bags, remaining liquid, or greasy vs. clean cardboard), pause before finalizing the verdict and prompt a 1-tap confirmation (*"Empty & dry?"* or *"Greasy / food-soiled?"*) or show the top 2 candidate items.

---

## 3. Frontend: City Rules & Prep Explorer (`src/app/rules/page.tsx`)

- **Top Bar:** City switcher pills (`San Francisco, CA`, `Berlin, DE`, `New York, NY`) that swap the active rulepack and re-evaluate any active search.
- **Multi-Modal Input Bar:**
  - **Text Entry:** Debounced search input calling `/api/classify` (Gemini Decision 1) + instant local tag filtering.
  - **Image Upload:** Upload button / dropzone for photos of items.
  - **Laptop Webcam:** Toggleable `getUserMedia` camera drawer with a "Capture & Classify" button.
- **3-Stream Matrix:**
  - **Recycle · Blue** (clean, dry paper, cardboard, metal, glass, rigid plastics + prep rule callout)
  - **Compost · Green** (food scraps, greasy paper + prep rule callout)
  - **Trash · Black** (multi-layer wrappers, soft plastic film, mixed materials)

---

## 4. Verification

- **Unit Tests:** Verify `ruleEngine.ts` returns the correct bin and prep step across `sf-ca`, `berlin-de`, and `nyc-ny` for edge cases (pizza box, coffee cup + lid, plastic film).
- **API & UI Check:** Test `/api/classify` with Gemini Decision 1 structured output and confirm the 3-stream matrix updates cleanly when switching cities.
