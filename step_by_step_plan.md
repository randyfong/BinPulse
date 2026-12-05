# Step-by-Step Implementation Plan: BinPulse

This plan restructures [implementation_plan.md](file:///Users/randyfong/Antigravity/BinPulse/implementation_plan.md) into decoupled folders:
- `frontend/` — UI & multi-modal capture (text, image upload, webcam)
- `backend/` — HTTP API and deterministic municipal rule engine
- `gemini-classifier/` — Standalone Gemini Decision 1 perception & structured-output classification package
- `shared/` — Shared TypeScript types, constants, and schemas across all packages
- `data/rules/` — Municipal JSON rulebooks separated from application code
- `scripts/` — Validation and evaluation utilities

---

## Target Directory Structure

```text
BinPulse/
├── frontend/                  # Next.js / React app (UI 03: City Rules & Prep Explorer)
│   ├── src/
│   │   ├── app/rules/page.tsx
│   │   ├── components/
│   │   │   ├── CitySwitcher.tsx
│   │   │   ├── MultiModalInput.tsx
│   │   │   ├── WebcamDrawer.tsx
│   │   │   └── StreamMatrix.tsx
│   │   └── lib/api.ts
│   └── package.json
├── backend/                   # Node.js + TypeScript API server
│   ├── src/
│   │   ├── engine/ruleEngine.ts
│   │   ├── routes/
│   │   │   ├── classify.ts
│   │   │   └── rules.ts
│   │   └── server.ts
│   ├── tests/ruleEngine.test.ts
│   └── package.json
├── gemini-classifier/         # Standalone Gemini Decision 1 classification module
│   ├── src/
│   │   ├── prompts.ts         # System & multimodal prompt templates
│   │   └── classifier.ts      # Gemini Decision 1 client (text, image, webcam)
│   ├── tests/classifier.test.ts
│   └── package.json
├── shared/                    # Shared types, schemas & constants
│   ├── src/
│   │   ├── types.ts           # MaterialType, BinType, CityId, RuleEntry, ClassificationResult
│   │   └── schemas.ts         # Runtime validation schemas (e.g., Zod)
│   └── package.json
├── data/                      # Municipal policy data
│   └── rules/
│       ├── sf-ca.json
│       ├── berlin-de.json
│       └── nyc-ny.json
└── scripts/                   # Standalone CLI utilities
    ├── validate-rules.ts      # Validate data/rules/*.json against shared schemas
    └── eval-classifier.ts     # Batch evaluation for gemini-classifier
```

---

## Step 1: Workspace & Package Initialization
1. Create `frontend/`, `backend/`, `gemini-classifier/`, `shared/`, `data/rules/`, and `scripts/`.
2. Initialize `package.json` and `tsconfig.json` in `shared/`, `gemini-classifier/`, and `backend/`, and scaffold the Next.js app in `frontend/`.
3. Configure `frontend/`, `backend/`, and `gemini-classifier/` to import `shared/` as a local workspace dependency, and `backend/` to import `gemini-classifier/`.
4. Set up `.env` handling for `GEMINI_API_KEY` (`backend/` / `gemini-classifier/`) and `NEXT_PUBLIC_API_URL` (`frontend/`).

## Step 2: Implement `shared/` & `data/rules/`
1. **Define Shared Types & Schemas (`shared/src/`):**
   - `MaterialType`: `"paper" | "cardboard" | "plastic_rigid" | "plastic_film" | "metal" | "glass" | "organic" | "mixed"`
   - `BinType`: `"recycle" | "compost" | "trash"`
   - `CityId`: `"sf-ca" | "berlin-de" | "nyc-ny"`
   - `ClassificationResult`: `item_guess`, `material`, `confidence`, `ambiguity_flags`, `suggested_tags`
   - `RuleEntry`: `id`, `item_tags`, `material`, `bin`, `prep_step`, `uncertainty_prompt`, `official_ref`, `official_url`
2. **Author City Rulebooks (`data/rules/`):**
   - Create `sf-ca.json`, `berlin-de.json`, and `nyc-ny.json` using the `RuleEntry` schema.
3. **Add Rule Validator (`scripts/validate-rules.ts`):**
   - Validate all `data/rules/*.json` files against `shared/src/schemas.ts`.

## Step 3: Implement `gemini-classifier/` (Stage 1 — Perception)
1. **Create Classifier (`gemini-classifier/src/classifier.ts`):**
   - Implement `classifyItem(input: { text?: string; imageBase64?: string; mimeType?: string }): Promise<ClassificationResult>`.
   - Use Gemini Decision 1 with structured JSON output enforcing `ClassificationResult` from `shared/`.
   - Support all three input modes: text query, uploaded image (`jpeg`/`png`/`webp`), and webcam snapshot.

## Step 4: Implement `backend/` (Stage 2 — Municipal Rules & API)
1. **Build Deterministic Rule Engine (`backend/src/engine/ruleEngine.ts`):**
   - Load city rulebooks from `data/rules/` and match `item_guess`, `material`, and `suggested_tags`.
   - Apply confidence & ambiguity guardrails: if `confidence < 0.75` or `ambiguity_flags.length > 0`, return `needs_confirmation: true` with the `uncertainty_prompt` and top 2 candidate items.
2. **Expose API Routes (`backend/src/routes/`):**
   - `POST /api/classify` — Accepts `{ city, text?, imageBase64?, mimeType? }`, calls `gemini-classifier`, runs `ruleEngine.ts`, and returns the classification + bin verdict.
   - `GET /api/rules?city=sf-ca` — Returns the full rulebook for local tag filtering in the UI.

## Step 5: Implement `frontend/` (UI 03 — City Rules & Prep Explorer)
1. **Top Navigation & City Switcher (`CitySwitcher.tsx`):**
   - Left: `B` logo badge with `BinPulse / Official City Rules`.
   - Center: Navigation tabs (`Live Scan`, `Sort Score`, `City Rules` active with bottom underline, `Building View`).
   - Right: City switcher pills (`San Francisco, CA` active dark pill, `Berlin, DE`, `New York, NY`) that swap the active city and re-evaluate any active search.
2. **Search & Multi-Modal Input Bar (`MultiModalInput.tsx` & `WebcamDrawer.tsx`):**
   - Full-width rounded search bar (`Search an item or material (e.g. "plastic film", "coffee cup", "foil")...`) with a right-aligned grounding badge (e.g., `Grounded in Recology SF`, updating per active city).
   - **Text Entry:** Debounced search calling `POST /api/classify` + instant local tag filtering from `GET /api/rules`.
   - **Image Upload:** Drag-and-drop / file picker (`jpeg`, `png`, `webp`) converted to base64.
   - **Laptop Webcam:** Toggleable `navigator.mediaDevices.getUserMedia` drawer with a 1-click "Capture & Classify" button.
3. **3-Stream Matrix (`StreamMatrix.tsx`):**
   - Three equal-width rounded cards on a warm off-white canvas: **Recycle · Blue** (blue dot & blue-tinted callout), **Compost · Green** (green dot & green-tinted callout), and **Trash · Black** (dark dot & neutral gray callout).
   - Each card renders a stream summary, a highlighted **Prep Rule** (or **When in doubt**) callout box, a bulleted list of example items, and 1-tap ambiguity confirmation prompts when `needs_confirmation` is true.

## Step 6: Verification
1. **Rulebook Validation:** Run `scripts/validate-rules.ts` to confirm `data/rules/*.json` conform to `shared/` schemas.
2. **Rule Engine Unit Tests (`backend/tests/ruleEngine.test.ts`):**
   - Verify `sf-ca`, `berlin-de`, and `nyc-ny` return the expected bin and prep step for edge cases (greasy pizza box, coffee cup + lid, plastic film) and trigger confirmation prompts when `confidence < 0.75`.
3. **Classifier Integration Check (`gemini-classifier/tests/classifier.test.ts`):**
   - Verify structured JSON output conforms to `ClassificationResult` for text and image inputs.
4. **End-to-End UI Check:**
   - Start `backend/` and `frontend/`, test all three input modes, and confirm the 3-stream matrix updates cleanly when switching cities.
