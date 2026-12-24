import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bilingualSchema } from "../src/schema";
import {
  amount,
  stepsFor,
  formatNumber,
  fridge,
  matches,
  shopping,
} from "../src/kitchen";
import { localise, switchQuery, yieldText } from "../src/locale";

const read = (slug: string) =>
  bilingualSchema.parse(
    JSON.parse(readFileSync("recipes/" + slug + ".json", "utf8")),
  );
test("les quantités, le rendement et les notes sont partagés entre les deux langues", () => {
  const source = read("risotto-aux-cepes");
  const en = localise(source, "en");
  assert.equal(en.servings, source.servings);
  assert.equal(en.ingredients[5].quantity, source.ingredients[5].quantity);
  assert.equal(en.source, source.source);
  assert.equal(
    stepsFor(en, 2, "en")[0],
    "Bring 1,000 ml of water to the boil.",
  );
  assert.equal(stepsFor(source, 2)[0], "Fais bouillir 1 000 ml d’eau.");
  assert.ok(matches(source, "cèpes"));
  assert.ok(matches(source, "porcini"));
  assert.ok(matches(source, "autumn dinner"));
  assert.match(shopping(en, 2, "en"), /360 g · Risotto rice/);
  assert.equal(
    amount({ name: "Garlic", unit: "gousse", quantity: 2 }, 1, "en"),
    "2 cloves",
  );
  assert.equal(
    amount({ name: "Salt", unit: "c. à café", quantity: 1 }, 0.5, "en"),
    "½ tsp",
  );
  assert.equal(
    amount({ name: "Oil", unit: "c. à soupe", quantity: 2 }, 1, "en"),
    "2 tbsp",
  );
  assert.equal(formatNumber(3.456, "en"), "3.46");
  assert.equal(yieldText(1, "en"), "1 person");
  assert.equal(yieldText(2, "en"), "2 people");
  assert.equal(yieldText(3, "en", "cookie"), "3 cookies");
  const panna = localise(read("panna-cotta-vanille"), "en");
  assert.match(shopping(panna, 1, "en"), /3 ½ sheets · Gelatine/);
  assert.match(shopping(panna, 1, "en"), /1 pod · Vanilla/);
  assert.deepEqual(fridge(panna, ["strawberry", "orange"]), ["strawberry"]);
  assert.deepEqual(fridge(localise(read("sorbet-tomate"), "en"), ["tomato"]), [
    "tomato",
  ]);
});
test("la validation exige les textes et les mêmes références de quantité", () => {
  const r = read("risotto-aux-cepes");
  assert.ok(!bilingualSchema.safeParse({ ...r, en: undefined }).success);
  const en = {
    ...r.en!,
    steps: ["Bring the water to the boil.", ...r.en!.steps.slice(1)],
  };
  assert.ok(!bilingualSchema.safeParse({ ...r, en }).success);
  assert.ok(
    !bilingualSchema.safeParse({ ...r, en: { ...r.en, timeNote: undefined } })
      .success,
  );
  assert.ok(
    !bilingualSchema.safeParse({ ...r, en: { ...r.en, servings: 3 } }).success,
  );
  assert.ok(
    !bilingualSchema.safeParse({
      ...r,
      ingredients: r.ingredients.map((i) => ({ ...i, en: undefined })),
    }).success,
  );
});
test("les liens gardent les filtres et les portions", () => {
  assert.equal(switchQuery("?q=rice&personnes=6", "en"), "q=rice&people=6");
  assert.equal(switchQuery("?quantity=3", "fr"), "quantite=3");
});
