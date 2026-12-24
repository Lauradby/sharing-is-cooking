import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { renderToString } from "react-dom/server";
import { App } from "./App";
import { link, paths, recipes, recipePath } from "./data";
import { stepsFor, ingredientLine } from "./kitchen";

const origin = process.env.SITE_URL?.replace(/\/$/, "");
const template = await readFile("dist/index.html", "utf8");
function esc(s: string) {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
const sitemap: string[] = [];
for (const [path, name] of Object.entries({
  ...paths,
  404: "Page introuvable",
})) {
  const r = recipes.find((r) => recipePath(r) === path);
  const url = origin ? origin + (path ? "/" + path : "") + "/" : link(path);
  const image =
    (origin ? origin + "/" : link()) +
    (r?.image || "images/brand/sharing-is-cooking.jpg");
  const title = name + " · Sharing is Cooking";
  const desc =
    r?.description ||
    (r
      ? r.title +
        " · Ingrédients et préparation pas à pas" +
        (r.credits ? " par " + r.credits.join(" et ") : "") +
        "."
      : "Des recettes à partager entre amis. Découvre les plats, les desserts et les idées de la communauté Sharing is Cooking.");
  const hidden = path === "404";
  if (!hidden) sitemap.push(url);
  const meta = [
    '<meta name="description" content="' + esc(desc) + '">',
    hidden
      ? '<meta name="robots" content="noindex">'
      : origin
        ? '<link rel="canonical" href="' + esc(url) + '">'
        : "",
    ...Object.entries({
      title,
      description: desc,
      url,
      image,
      type: r ? "article" : "website",
      locale: "fr_FR",
    }).map(
      ([k, v]) => '<meta property="og:' + k + '" content="' + esc(v) + '">',
    ),
    r
      ? '<script type="application/ld+json">' +
        JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Recipe",
          name: r.title,
          image: [image],
          description: desc,
          datePublished: r.published,
          author: r.credits?.map((name) => ({ "@type": "Person", name })),
          recipeCategory: r.categories,
          recipeYield: r.servings
            ? r.servings +
              " " +
              (r.yieldUnit || "portion") +
              (r.servings > 1 ? "s" : "")
            : undefined,
          recipeIngredient: r.ingredients.map((i) => ingredientLine(i, 1)),
          recipeInstructions: stepsFor(r, 1).map((text) => ({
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
    .replace(
      "<title>Sharing is Cooking</title>",
      () => "<title>" + esc(title) + "</title>",
    )
    .replace("<!--meta-->", () => meta)
    .replace("<!--app-->", () => renderToString(<App path={path} />));
  if (!html.includes("<main") || !html.includes("og:title"))
    throw Error("Modèle HTML incomplet");
  const dest =
    "dist/" +
    (path === "404" ? "404.html" : (path ? path + "/" : "") + "index.html");
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, html);
}
if (origin)
  await writeFile(
    "dist/sitemap.xml",
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      sitemap.map((u) => "<url><loc>" + esc(u) + "</loc></url>").join("") +
      "</urlset>",
  );
console.log("Pages statiques générées", Object.keys(paths).length);
