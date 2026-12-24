import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
const [, , source, slug, overwrite] = process.argv;
if (!source || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? ""))
  throw Error("npm run photo -- fichier.jpg mon-slug [--replace]");
const folder = "public/images/recipes";
await mkdir(folder, { recursive: true });
const stem = folder + "/" + slug;
const files = [stem + ".webp", stem + "-sm.webp"];
if (files.some((f) => existsSync(f)) && overwrite !== "--replace")
  throw Error("Photo déjà présente. Remplacement explicite requis.");
const input = sharp(source).rotate().toColourspace("srgb");
const buffers = await Promise.all(
  [1440, 640].map((width) =>
    input
      .clone()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer(),
  ),
);
for (const [i, file] of files.entries()) await writeFile(file, buffers[i]);
console.log("Photos optimisées", files.join(", "));
