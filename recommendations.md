# BinPulse (SortScore): Laptop-Camera Recycling & Composting Assistant

A browser-based web application for the **Ceach the bin** challenge that pairs **city-rule-grounded item classification** with **real-time behavioral feedback ("Oura ring for sorting")**.

---

## 1. Problem & Opportunity Summary

* **The Feedback Gap:** Recology SF's truck cameras logged **10,700** contamination events in Rate Year 2025, yet only **286** letters went out—meaning **~97%** of caught mistakes never reach the person who threw the item away.
* **High Stakes:** SF building audits fail above **10%** contamination in recycling or **5%** in compost, triggering 24 months of a Zero Waste Facilitator and fines up to **$1,000/day**.
* **Where Laptop Webcams Fit Best:** Workstation desks, office kitchens, back-of-house restaurant prep/dish stations, and apartment/dorm study areas where users already have a laptop open when disposing of cups, takeout packaging, and food scraps.

---

## 2. Core Concept: Classifier + Habit Loop

1. **Live Laptop Camera Scan:** Uses `navigator.mediaDevices.getUserMedia` to stream live video or capture a still frame of an item held up to the laptop webcam, identifies the item/material, and maps it against **official municipal rules** (starting with **Recology SF / SF Environment**) rather than generic internet guesses.
2. **3-Stream Verdict + Actionable Prep:** Routes the item to **Recycle (Blue)**, **Compost (Green)**, or **Trash (Black/Landfill)**—plus **Special/Hazardous/Reuse** flags—and explains any required prep step:
   * *Example:* "Grease-stained pizza box → **Compost** in SF (tear off clean, dry lid to **Recycle**)."
   * *Example:* "Empty & rinse liquids first; never put loose plastic bags in **Recycle**."
3. **"Oura Ring" Sorting Score (Behavior Over Time):** Tracks a rolling **Clean-Sort Score (0–100)**, streaks, and repeat item mistakes (e.g., *"4th coffee cup lid or film wrapper checked this week"*), demonstrating measurable **behavior change** rather than acting as a one-off lookup tool.

---

## 3. Proposed Architecture & Key Features

| Layer | What to Build | Why It Fits the Challenge |
| :--- | :--- | :--- |
| **Camera & Vision** | Browser webcam capture (`getUserMedia`) + lightweight client/server vision model (detecting packaging, cups, foil, foodware, and labels) + quick-pick fallback | Works on standard laptops with zero installation; handles glare, angles, and ambiguous materials |
| **Official Rule Engine** | Structured municipal rules database (starting with **SF Environment / Recology SF**) with rule citations, exceptions, and prep steps | Enforces *"rules must come from the city's official guide"* and prevents hallucinated rules |
| **Behavior & Score Engine** | Personal & station **Sort Score**, mistake pattern tracker, "Before vs. After" habit chart, and optional station QR/code link | Directly addresses *"show a person changing what they do, not just a classifier"* and Oura-style feedback |
| **Manager / SB 1383 View** | Optional anonymized roll-up for a café, office, or multifamily building showing top offending items and contamination risk vs. SF's **10% recycling / 5% compost** thresholds | Connects daily sorting habits to property bills, audit risk, and California SB 1383 education rules |

---

## 4. Recommended Tech Stack (Fast to Prototype)

* **Frontend:** Next.js or React + TypeScript + Tailwind CSS, using `getUserMedia` for webcam preview/snapshot and `localStorage` (plus optional backend database) for Sort Score history.
* **Vision / Classification:** Multimodal vision API or a two-stage pipeline (fast frame capture + structured JSON classification returning `item_guess`, `material`, `confidence`, and `needs_user_confirmation`).
* **Rules Data:** JSON rulebook keyed by `city_id` (starting with `sf-ca`), material/item tags, bin destination (`recycle` | `compost` | `trash` | `special`), required prep steps, and official reference URL.

---

## 5. Practical Guardrails for Laptop Camera Scanning

1. **Be Honest About Uncertainty:** Laptop webcams cannot see inside closed bags, detect remaining liquid in a cup, or always distinguish grease-soaked cardboard from clean cardboard. Display confidence and prompt a 1-tap confirmation (e.g., *"Empty & dry?"* or *"Greasy/food-soiled?"*) before finalizing the verdict and updating the Sort Score.
2. **Design for Behavior Change, Not Guilt:** Frame wrong guesses as *"Catch of the day"* learning moments and reward downward trends in repeat mistakes (e.g., dropping contamination errors from 30% to under 5% over two weeks).
3. **Start with SF Rules, Keep City Switching Modular:** Ground the MVP in San Francisco's official rules first, while structuring the rule schema so new cities can be added via separate JSON rule packs.