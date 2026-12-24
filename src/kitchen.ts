import type { Ingredient, Recipe } from "./schema";
export const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export function matches(r: Recipe, query: string) {
  const text = clean(
    [
      r.title,
      ...r.categories,
      ...r.tags,
      ...r.ingredients.flatMap((i) => [i.name, ...(i.aliases ?? []), i.note]),
    ].join(" "),
  );
  return clean(query)
    .split(" ")
    .every((w) => text.includes(w));
}
function tokens(s: string) {
  return clean(s)
    .split(" ")
    .filter(
      (w) =>
        ![
          "de",
          "des",
          "du",
          "d",
          "la",
          "le",
          "les",
          "a",
          "au",
          "et",
          "",
        ].includes(w),
    )
    .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
}
export function fridge(r: Recipe, terms: string[]) {
  return terms.filter((q) => {
    const words = tokens(q);
    return (
      words.length > 0 &&
      r.ingredients.some((i) => {
        const names = tokens([i.name, ...(i.aliases ?? [])].join(" "));
        return words.every((w) => names.includes(w));
      })
    );
  });
}
export const collections = [
  {
    name: "À partager entre amis",
    matches: (r: Recipe) => r.tags.includes("À partager"),
  },
  {
    name: "Un dîner à deux",
    matches: (r: Recipe) =>
      r.categories.includes("Dîner") &&
      (r.servings === 2 || r.tags.includes("À deux")),
  },
  {
    name: "Brunch du dimanche",
    matches: (r: Recipe) => r.categories.includes("Brunch"),
  },
  {
    name: "Recettes rapides",
    matches: (r: Recipe) => r.totalMin !== undefined && r.totalMin <= 30,
  },
  {
    name: "Petites gourmandises",
    matches: (r: Recipe) => r.categories.includes("Dessert"),
  },
  ...["Printemps", "Été", "Automne", "Hiver"].map((name) => ({
    name,
    matches: (r: Recipe) => r.tags.includes(name),
  })),
];
export type Duration = "prepMin" | "totalMin" | "cookMin";
export function withinTime(r: Recipe, limit: string) {
  if (!limit) return true;
  const [field, n] = limit.split("/");
  const value =
    field === "cookMin" ? (r.cookMax ?? r.cookMin) : r[field as Duration];
  return value !== undefined && value <= Number(n);
}
export const byPerson = (r: Recipe) =>
  !!r.servings && !r.yieldUnit && !r.locked;
export function draw(pool: Recipe[], seen: string[], random = Math.random) {
  if (!pool.length) return { choice: undefined, history: [] };
  let history = seen.filter((id) => pool.some((r) => r.id === id));
  let options = pool.filter((r) => !history.includes(r.id));
  if (!options.length) {
    options =
      pool.length === 1 ? pool : pool.filter((r) => r.id !== history.at(-1));
    history = [];
  }
  const choice = options[Math.floor(random() * options.length)];
  return { choice, history: [...history, choice.id] };
}
const fractions: [number, string][] = [
  [0.125, "⅛"],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.375, "⅜"],
  [0.5, "½"],
  [0.625, "⅝"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
  [0.875, "⅞"],
];
export function format(n: number) {
  const whole = Math.floor(n);
  const fraction = fractions.find(
    ([val]) => Math.abs(n - whole - val) < 0.00001,
  );
  if (fraction) return (whole ? whole + " " : "") + fraction[1];
  return n.toLocaleString("fr-FR", { maximumFractionDigits: n < 0.1 ? 4 : 2 });
}
export function amount(i: Ingredient, ratio: number) {
  if (i.quantity == null) return "";
  const n = i.quantity * (i.scaling === "fixed" ? 1 : ratio);
  let u: string = i.unit ?? "";
  if (u === "pièce") u = "";
  if (
    n >= 2 &&
    [
      "verre",
      "feuille",
      "gousse",
      "cube",
      "sachet",
      "poignée",
      "bouquet",
      "tige",
      "pincée",
      "morceau",
    ].includes(u)
  )
    u += u === "morceau" ? "x" : "s";
  return format(n) + (u ? " " + u : "");
}
export function ingredientLine(i: Ingredient, ratio: number) {
  const q = amount(i, ratio);
  return (q ? q + " · " : "") + i.name + (i.note ? " (" + i.note + ")" : "");
}
export const stepsFor = (r: Recipe, ratio: number) =>
  r.steps.map((step) =>
    step.replace(/\{(yield|\d+)\}/g, (_, key) =>
      key === "yield"
        ? format((r.servings || 1) * ratio)
        : amount(r.ingredients[+key], ratio),
    ),
  );
export function shopping(r: Recipe, ratio: number) {
  return r.ingredients
    .map(
      (i, k) =>
        (i.group && i.group !== r.ingredients[k - 1]?.group
          ? "\n" + i.group + "\n"
          : "") +
        "• " +
        ingredientLine(i, ratio),
    )
    .join("\n")
    .trim();
}
