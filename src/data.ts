import type { Recipe } from "./schema";
export const recipes = Object.values(
  import.meta.glob<Recipe>("../recipes/*.json", {
    eager: true,
    import: "default",
  }),
).sort(
  (a, b) =>
    (b.published || "").localeCompare(a.published || "") ||
    a.title.localeCompare(b.title, "fr"),
);
export const base = import.meta.env.BASE_URL;
export const link = (path = "") => base + (path ? path + "/" : "");
export const recipePath = (r: Recipe) => "recettes/" + r.slug;
export const paths: Record<string, string> = {
  "": "Le livre de recettes",
  recettes: "Toutes les recettes",
  "on-mange-quoi": "On mange quoi ?",
  frigo: "Dans mon frigo",
  ...Object.fromEntries(recipes.map((r) => [recipePath(r), r.title])),
};
export const instagram = "https://www.instagram.com/sharing_is_cooking_/";
