import { createContext, useContext } from "react";
import type { Recipe } from "./schema";
import { localise, labelFor, type Language } from "./locale";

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
export const instagram = "https://www.instagram.com/sharing_is_cooking_/";
export const recipePath = (r: Recipe) => "recettes/" + r.slug;

function makeSite(lang: Language) {
  const t = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const label = (key: string) => labelFor(key, lang);
  const items = recipes.map((r) => localise(r, lang));
  const paths: Record<string, string> = {
    "": t("Le livre de recettes", "The cookbook"),
    recettes: t("Toutes les recettes", "All recipes"),
    "on-mange-quoi": t("On mange quoi ?", "What shall we cook?"),
    frigo: t("Dans mon frigo", "In my fridge"),
    ...Object.fromEntries(items.map((r) => [recipePath(r), r.title])),
  };
  const englishPaths: Record<string, string> = {
    "": "en",
    recettes: "en/recipes",
    "on-mange-quoi": "en/what-to-cook",
    frigo: "en/fridge",
    ...Object.fromEntries(
      items.map((r) => [recipePath(r), "en/recipes/" + (r.en?.slug ?? r.slug)]),
    ),
  };
  const route = (path: string) => (lang === "en" ? englishPaths[path] : path);
  const link = (path = "") => base + (route(path) ? route(path) + "/" : "");
  const pages = Object.keys(paths);
  const pageByRoute = new Map(pages.map((p) => [route(p), p]));
  return {
    lang,
    t,
    label,
    recipes: items,
    paths,
    pages,
    route,
    link,
    pageByRoute,
    missing: t("Page introuvable", "Page not found"),
  };
}
export const sites = { fr: makeSite("fr"), en: makeSite("en") };
export const SiteContext = createContext(sites.fr);
export const useSite = () => useContext(SiteContext);
