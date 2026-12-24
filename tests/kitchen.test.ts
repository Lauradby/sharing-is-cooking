import { test } from "node:test";
import assert from "node:assert/strict";
import { schema, type Recipe } from "../src/schema";
import {
  amount,
  draw,
  format,
  fridge,
  matches,
  stepsFor,
  shopping,
  withinTime,
  collections,
} from "../src/kitchen";

// Données synthétiques, sans auteur, hors du catalogue.
const testRecord: Recipe = {
  slug: "test",
  id: "test",
  title: "Vérification",
  image: "images/recipes/test.webp",
  alt: "Test",
  servings: 4,
  prepMin: 5,
  totalMin: 30,
  cookMin: 10,
  cookMax: 14,
  ingredients: [
    { name: "Pâtes", unit: "g", quantity: 400 },
    { name: "Sel et poivre", note: "selon votre goût" },
    { name: "Eau", quantity: 1, unit: "l", scaling: "fixed", note: "fixe" },
  ],
  tags: ["Été"],
  categories: ["Dîner"],
  steps: ["{0}, 180 °C, 10 min."],
};
test("schéma strict", () => {
  assert.ok(schema.safeParse(testRecord).success);
  for (const change of [
    { servings: 0 },
    { slug: "../x" },
    { ingredients: [] },
    { steps: [""] },
    { steps: ["{25}"] },
    { cookMax: 2 },
    { totalMin: 15 },
    { published: "2025-02-29" },
    { ingredients: [{ quantity: -1, name: "test" }] },
    { source: "https://example.com" },
    { other: true },
  ]) {
    assert.equal(schema.safeParse({ ...testRecord, ...change }).success, false);
  }
});
test("unités, fractions, libellés, cuisson et mesures fixes", () => {
  const r = testRecord;
  assert.equal(stepsFor(r, 6 / 4)[0], "600 g, 180 °C, 10 min.");
  assert.match(
    shopping(r, 6 / 4),
    /600 g · Pâtes\n• Sel et poivre \(selon votre goût\)\n• 1 l · Eau/,
  );
  assert.deepEqual([0.25, 0.5, 0.75, 1.5, 2 / 3, 1 / 3, 3.456].map(format), [
    "¼",
    "½",
    "¾",
    "1 ½",
    "⅔",
    "⅓",
    "3,46",
  ]);
  for (const unit of [
    "g",
    "kg",
    "ml",
    "cl",
    "l",
    "c. à café",
    "c. à soupe",
  ] as const)
    assert.equal(
      amount({ name: "Test", quantity: 2, unit }, 0.25),
      "½ " + unit,
    );
  assert.equal(amount({ name: "Œuf", quantity: 1 }, 0.5), "½");
});
test("mots, accents, collections et durées", () => {
  for (const term of ["verifi", "PATES", "ÉTÉ", "dINER", "sel pÂte"])
    assert.ok(matches(testRecord, term));
  assert.ok(!matches(testRecord, "ananas"));
  assert.deepEqual(fridge(testRecord, ["pate", "poivre", "ail"]), [
    "pate",
    "poivre",
  ]);
  assert.ok(collections.find((g) => g.name === "Été")?.matches(testRecord));
  assert.ok(!withinTime(testRecord, "cookMin/12"));
  assert.ok(withinTime(testRecord, "totalMin/30"));
  assert.ok(withinTime(testRecord, "prepMin/5"));
  assert.ok(!withinTime({ ...testRecord, prepMin: undefined }, "prepMin/15"));
});
test("aucune répétition avant épuisement, y compris au changement de cycle", () => {
  const items = ["a", "b", "c"].map((id) => ({ ...testRecord, id }));
  let history: string[] = [];
  const ids = [];
  for (let i = 0; i < 6; i++) {
    const result = draw(items, history, () => 0.99999);
    ids.push(result.choice?.id);
    history = result.history;
  }
  assert.equal(new Set(ids.slice(0, 3)).size, 3);
  assert.equal(new Set(ids.slice(3)).size, 3);
  assert.notEqual(ids[2], ids[3]);
  assert.equal(draw([], []).choice, undefined);
  assert.equal(draw([testRecord], ["test"]).choice?.id, "test");
});
