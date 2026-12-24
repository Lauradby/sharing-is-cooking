import { readdir, readFile } from "node:fs/promises";
import sharp from "sharp";
import { bilingualSchema } from "../src/schema.ts";
import { translations } from "../src/locale.ts";
const englishSlugs = new Set<string>();
const ids = new Set<string>(),
  slugs = new Set<string>();
let errors = 0;
for (const file of (await readdir("recipes")).filter((f) =>
  f.endsWith(".json"),
)) {
  try {
    const r = bilingualSchema.parse(
      JSON.parse(await readFile("recipes/" + file, "utf8")),
    );
    if (ids.has(r.id) || slugs.has(r.slug) || file !== r.slug + ".json")
      throw Error("Identifiant ou slug en double, ou nom incompatible");
    if (englishSlugs.has(r.en!.slug)) throw Error("Slug anglais en double");
    englishSlugs.add(r.en!.slug);
    for (const key of [...r.categories, ...r.tags])
      if (!Object.hasOwn(translations, key))
        throw Error("Ajouter la traduction de " + key + " dans src/locale.ts");
    ids.add(r.id);
    slugs.add(r.slug);
    for (const path of [r.image, r.image.replace(".webp", "-sm.webp")]) {
      const photo = sharp("public/" + path);
      const info = await photo.metadata();
      if (
        info.format !== "webp" ||
        info.width > (path.endsWith("-sm.webp") ? 640 : 1440)
      )
        throw Error("Photo invalide " + path);
      await photo.stats();
    }
  } catch (e) {
    console.error(file, String(e));
    errors++;
  }
}
if (errors) process.exitCode = 1;
else console.log(ids.size + " recettes bilingues vérifiées");
