import type { Recipe } from "./schema";

export type Language = "fr" | "en";
export const languages = ["fr", "en"] as const;
export const translations = {
  Dîner: "Dinner",
  Déjeuner: "Lunch",
  Entrée: "Starter",
  Apéro: "Appetiser",
  Dessert: "Dessert",
  Goûter: "Snack",
  Végétarien: "Vegetarian",
  Brunch: "Brunch",
  "Petit-déjeuner": "Breakfast",
  "À partager entre amis": "To share with friends",
  "Un dîner à deux": "Dinner for two",
  "Brunch du dimanche": "Sunday brunch",
  "Petites gourmandises": "Sweet treats",
  "Recettes rapides": "Quick recipes",
  Printemps: "Spring",
  Été: "Summer",
  Automne: "Autumn",
  Hiver: "Winter",
  Japon: "Japan",
  Nouilles: "Noodles",
  Udon: "Udon",
  Poisson: "Fish",
  "Sans cuisson": "No cooking",
  Pérou: "Peru",
  "À partager": "To share",
  Biscuit: "Biscuit",
  "Au four": "Oven-baked",
  Chocolat: "Chocolate",
  Légumes: "Vegetables",
  Tapas: "Tapas",
  Espagne: "Spain",
  Soupe: "Soup",
  Italie: "Italy",
  Verrines: "Dessert cups",
  Fruits: "Fruit",
  Pâtes: "Pasta",
  Meringue: "Meringue",
  Riz: "Rice",
  "À deux": "For two",
  Salade: "Salad",
  Glace: "Ice cream",
  Tarte: "Tart",
  Gratin: "Gratin",
  Fromage: "Cheese",
  Préparation: "Prep",
  "Temps total": "Total time",
  Cuisson: "Cook",
};
export function switchQuery(search: string, lang: Language) {
  const params = new URLSearchParams(search);
  for (const [fr, en] of [
    ["personnes", "people"],
    ["quantite", "quantity"],
  ]) {
    const [from, to] = lang === "fr" ? [en, fr] : [fr, en];
    const value = params.get(from);
    if (value !== null) {
      params.set(to, value);
      params.delete(from);
    }
  }
  return params.toString();
}
export function labelFor(key: string, lang: Language) {
  return lang === "en" && Object.hasOwn(translations, key)
    ? translations[key as keyof typeof translations]
    : key;
}
export function localise(r: Recipe, lang: Language): Recipe {
  // Preserve the French slug and taxonomy as stable internal identifiers.
  return {
    ...r,
    ...(lang === "en" ? r.en : {}),
    slug: r.slug,
    ingredients: r.ingredients.map((i) => ({
      ...i,
      ...(lang === "en" ? i.en : {}),
      unit: i.unit,
      aliases: [
        i.name,
        ...(i.aliases ?? []),
        i.en?.name ?? "",
        ...(i.en?.aliases ?? []),
      ],
    })),
  };
}
export function yieldText(n: number, lang: Language, unit?: string) {
  if (unit) return n + " " + unit + (n > 1 ? "s" : "");
  return (
    n +
    " " +
    (lang === "en"
      ? n === 1
        ? "person"
        : "people"
      : n === 1
        ? "personne"
        : "personnes")
  );
}
