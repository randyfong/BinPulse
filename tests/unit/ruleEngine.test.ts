import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { ClassificationResult } from "@binpulse/shared";
import {
  evaluateClassification,
  getRulesForCity,
} from "../../backend/src/engine/ruleEngine.js";

describe("ruleEngine", () => {
  it("loads rulebooks for all supported cities", () => {
    for (const city of ["sf-ca", "berlin-de", "nyc-ny"] as const) {
      const rules = getRulesForCity(city);
      assert.ok(rules.length > 0, `Expected rules for ${city}`);
    }
  });

  it("routes greasy pizza box to compost in sf-ca and trash in berlin-de and nyc-ny", () => {
    const greasyPizzaBox: ClassificationResult = {
      item_guess: "greasy pizza box",
      material: "cardboard",
      confidence: 0.92,
      ambiguity_flags: [],
      suggested_tags: ["pizza box", "soiled cardboard"],
    };

    const sf = evaluateClassification("sf-ca", greasyPizzaBox);
    assert.equal(sf.bin, "compost");
    assert.equal(sf.needs_confirmation, false);
    assert.ok(sf.prep_step.length > 0);

    const berlin = evaluateClassification("berlin-de", greasyPizzaBox);
    assert.equal(berlin.bin, "trash");

    const nyc = evaluateClassification("nyc-ny", greasyPizzaBox);
    assert.equal(nyc.bin, "compost");
  });

  it("routes coffee cup to trash across cities", () => {
    const coffeeCup: ClassificationResult = {
      item_guess: "paper coffee cup",
      material: "mixed",
      confidence: 0.88,
      ambiguity_flags: [],
      suggested_tags: ["coffee cup", "disposable cup"],
    };

    for (const city of ["sf-ca", "berlin-de", "nyc-ny"] as const) {
      const result = evaluateClassification(city, coffeeCup);
      assert.equal(result.bin, "trash");
      assert.ok(result.prep_step.length > 0);
    }
  });

  it("routes plastic film to trash in sf-ca and nyc-ny, and recycle in berlin-de", () => {
    const plasticFilm: ClassificationResult = {
      item_guess: "plastic bag",
      material: "plastic_film",
      confidence: 0.9,
      ambiguity_flags: [],
      suggested_tags: ["plastic film", "plastic bag"],
    };

    assert.equal(evaluateClassification("sf-ca", plasticFilm).bin, "trash");
    assert.equal(evaluateClassification("nyc-ny", plasticFilm).bin, "trash");
    assert.equal(evaluateClassification("berlin-de", plasticFilm).bin, "recycle");
  });

  it("triggers needs_confirmation with uncertainty_prompt and top 2 candidates when confidence < 0.75", () => {
    const uncertainItem: ClassificationResult = {
      item_guess: "coffee cup",
      material: "mixed",
      confidence: 0.62,
      ambiguity_flags: [],
      suggested_tags: ["disposable cup"],
    };

    const result = evaluateClassification("sf-ca", uncertainItem);
    assert.equal(result.needs_confirmation, true);
    assert.ok(
      typeof result.uncertainty_prompt === "string" &&
        result.uncertainty_prompt.length > 0
    );
    assert.ok(result.candidates.length <= 2 && result.candidates.length > 0);
  });

  it("triggers needs_confirmation when ambiguity_flags are present", () => {
    const flaggedItem: ClassificationResult = {
      item_guess: "pizza box",
      material: "cardboard",
      confidence: 0.85,
      ambiguity_flags: ["possible_food_residue"],
      suggested_tags: ["pizza box"],
    };

    const result = evaluateClassification("sf-ca", flaggedItem);
    assert.equal(result.needs_confirmation, true);
    assert.ok(result.uncertainty_prompt);
  });
});
