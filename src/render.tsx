import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { renderToString } from "react-dom/server";
import { App } from "./App";
import { base, sites, recipePath } from "./data";
import { languages, type Language } from "./locale";
import { stepsFor, ingredientLine } from "./kitchen";

const origin = process.env.SITE_URL?.replace(/\/$/, "");
const root = origin ? origin + "/" : base;
const template = await readFile("dist/index.html", "utf8");
function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
function urlFor(path: string, lang: Language) {
  const route = sites[lang].route(path);
  return root + (route ? route + "/" : "");
}

const sitemap: string[] = [];
for (const lang of languages) {
  const { recipes, paths, pages, missing, t, label, route } = sites[lang];
  for (const path of [...pages, ...(lang === "fr" ? ["404"] : [])]) {
    const hidden = path === "404";
    const r = recipes.find((r) => recipePath(r) === path);
    const url = hidden ? root + "404.html" : urlFor(path, lang);
    const image = root + (r?.image || "images/brand/sharing-is-cooking.jpg");
    const title = (paths[path] ?? missing) + " · Sharing is Cooking";
    const desc =
      r?.description ||
      (r
        ? r.title +
          t(
            " · Ingrédients et préparation pas à pas",
            " · Ingredients and step-by-step instructions",
          ) +
          (r.credits
            ? t(" par ", " by ") + r.credits.join(t(" et ", " and "))
            : "") +
          "."
        : t(
            "Des recettes à partager entre amis. Découvre les plats, les desserts et les idées de la communauté Sharing is Cooking.",
            "Recipes to share with friends. Explore meals, desserts and ideas from the Sharing is Cooking community.",
          ));
    if (!hidden) sitemap.push(url);
    const meta = [
      '<meta name="description" content="' + esc(desc) + '">',
      hidden
        ? '<meta name="robots" content="noindex">'
        : origin
          ? '<link rel="canonical" href="' + esc(url) + '">'
          : "",
      ...(hidden
        ? []
        : [...languages, "x-default" as const].map(
            (code) =>
              '<link rel="alternate" hreflang="' +
              code +
              '" href="' +
              esc(urlFor(path, code === "x-default" ? "fr" : code)) +
              '">',
          )),
      ...Object.entries({
        title,
        description: desc,
        url,
        image,
        type: r ? "article" : "website",
        locale: t("fr_FR", "en_GB"),
        "locale:alternate": t("en_GB", "fr_FR"),
        "image:alt": r?.alt ?? "Sharing is Cooking",
      }).map(
        ([k, v]) => '<meta property="og:' + k + '" content="' + esc(v) + '">',
      ),
      r
        ? '<script type="application/ld+json">' +
          JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Recipe",
            inLanguage: lang,
            name: r.title,
            image: [image],
            description: desc,
            datePublished: r.published,
            author: r.credits?.map((name) => ({ "@type": "Person", name })),
            recipeCategory: r.categories.map(label),
            keywords: r.tags.map(label).join(", "),
            recipeYield: r.servings
              ? r.servings +
                " " +
                (r.yieldUnit || t("portion", "serving")) +
                (r.servings > 1 ? "s" : "")
              : undefined,
            recipeIngredient: r.ingredients.map((i) =>
              ingredientLine(i, 1, lang),
            ),
            recipeInstructions: stepsFor(r, 1, lang).map((text) => ({
              "@type": "HowToStep",
              text,
            })),
            prepTime:
              r.prepMin !== undefined ? "PT" + r.prepMin + "M" : undefined,
            cookTime:
              r.cookMin && !r.cookMax ? "PT" + r.cookMin + "M" : undefined,
            totalTime: r.totalMin ? "PT" + r.totalMin + "M" : undefined,
            isBasedOn: r.source,
          }).replaceAll("<", "\\u003c") +
          "</script>"
        : "",
    ].join("\n");
    const html = template
      .replace('<html lang="fr">', '<html lang="' + lang + '">')
      .replace(
        "<title>Sharing is Cooking</title>",
        () => "<title>" + esc(title) + "</title>",
      )
      .replace("<!--meta-->", () => meta)
      .replace("<!--app-->", () =>
        renderToString(<App path={path} lang={lang} />),
      );
    if (
      !html.includes("<main") ||
      !html.includes("og:title") ||
      !html.includes('<html lang="' + lang + '">')
    )
      throw Error("Modèle HTML incomplet");
    const dest =
      "dist/" +
      (hidden
        ? "404.html"
        : (route(path) ? route(path) + "/" : "") + "index.html");
    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, html);
  }
}
if (origin)
  await writeFile(
    "dist/sitemap.xml",
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      sitemap.map((u) => "<url><loc>" + esc(u) + "</loc></url>").join("") +
      "</urlset>",
  );
console.log("Pages statiques générées (FR et EN)", sitemap.length);
