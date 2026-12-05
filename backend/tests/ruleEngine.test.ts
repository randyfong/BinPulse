import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateClassification, getRulesForCity } from "../src/engine/ruleEngine.js";
import type { ClassificationResult } from "@binpulse/shared";

function makeClassification(
  overrides: Partial<ClassificationResult>
): ClassificationResult {
  return {
    item_guess: "unknown item",
    material: "mixed",
    confidence: 0.92,
    ambiguity_flags: [],
    suggested_tags: [],
    ...overrides,
  };
}

describe("ruleEngine", () => {
  it("loads rulebooks for sf-ca, berlin-de, and nyc-ny", () => {
    assert.ok(getRulesForCity("sf-ca").length > 0);
    assert.ok(getRulesForCity("berlin-de").length > 0);
    assert.ok(getRulesForCity("nyc-ny").length > 0);
  });

  it("routes greasy pizza box differently across cities", () => {
    const greasyPizzaBox = makeClassification({
      item_guess: "greasy pizza box",
      material: "cardboard",
      suggested_tags: ["pizza box", "greasy cardboard"],
    });

    const sf = evaluateClassification("sf-ca", greasyPizzaBox);
    assert.equal(sf.bin, "compost");
    assert.ok(sf.prep_step.length > 0);
    assert.equal(sf.needs_confirmation, false);

    const berlin = evaluateClassification("berlin-de", greasyPizzaBox);
    assert.equal(berlin.bin, "trash");
    assert.ok(berlin.prep_step.length > 0);

    const nyc = evaluateClassification("nyc-ny", greasyPizzaBox);
    assert.equal(nyc.bin, "compost");
    assert.ok(nyc.prep_step.length > 0);
  });

  it("routes coffee cup + lid and plastic film according to municipal rules", () => {
    const coffeeCup = makeClassification({
      item_guess: "coffee cup",
      material: "mixed",
      suggested_tags: ["coffee cup", "lid"],
    });

    const sfCup = evaluateClassification("sf-ca", coffeeCup);
    assert.equal(sfCup.bin, "trash");
    assert.ok(sfCup.prep_step.length > 0);

    const plasticFilm = makeClassification({
      item_guess: "plastic film",
      material: "plastic_film",
      suggested_tags: ["plastic bag", "wrapper"],
    });

    const sfFilm = evaluateClassification("sf-ca", plasticFilm);
    assert.equal(sfFilm.bin, "trash");

    const berlinFilm = evaluateClassification("berlin-de", plasticFilm);
    assert.equal(berlinFilm.bin, "recycle");

    const nycFilm = evaluateClassification("nyc-ny", plasticFilm);
    assert.equal(nycFilm.bin, "trash");
  });

  it("triggers confirmation prompt when confidence < 0.75", () => {
    const lowConfidence = makeClassification({
      item_guess: "coffee cup",
      material: "mixed",
      confidence: 0.62,
      ambiguity_flags: [],
      suggested_tags: ["cup"],
    });

    const result = evaluateClassification("sf-ca", lowConfidence);
    assert.equal(result.needs_confirmation, true);
    assert.ok(result.uncertainty_prompt && result.uncertainty_prompt.length > 0);
    assert.ok(result.candidates.length >= 1 && result.candidates.length <= 2);
  });

  it("triggers confirmation prompt when ambiguity_flags is non-empty", () => {
    const ambiguous = makeClassification({
      item_guess: "pizza box",
      material: "cardboard",
      confidence: 0.9,
      ambiguity_flags: ["unclear if greasy or clean"],
      suggested_tags: ["pizza box"],
    });

    const result = evaluateClassification("sf-ca", ambiguous);
    assert.equal(result.needs_confirmation, true);
    assert.ok(result.uncertainty_prompt && result.uncertainty_prompt.length > 0);
  });
});
