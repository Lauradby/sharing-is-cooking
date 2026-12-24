import { z } from "zod";
const text = z.string().trim().min(1);
const slug = text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const unique = z
  .array(text)
  .refine((a) => a.length === new Set(a).size, "Doublon");
const minutes = z.int().nonnegative();
const englishIngredient = z.strictObject({
  name: text,
  note: text.optional(),
  group: text.optional(),
  aliases: unique.optional(),
  // A gousse of vanilla is a pod, a feuille of gelatine is a sheet.
  unit: z.enum(["pod", "sheet"]).optional(),
});
const englishRecipe = z.strictObject({
  slug,
  title: text,
  alt: text,
  steps: z.array(text).min(1),
  description: text.optional(),
  timeNote: text.optional(),
  scalingNote: text.optional(),
  yieldUnit: text.optional(),
});
const ingredient = z
  .strictObject({
    name: text,
    en: englishIngredient.optional(),
    quantity: z.number().positive().optional(),
    unit: z
      .enum([
        "g",
        "kg",
        "ml",
        "cl",
        "l",
        "c. à soupe",
        "c. à café",
        "verre",
        "feuille",
        "gousse",
        "pièce",
        "cube",
        "sachet",
        "poignée",
        "bouquet",
        "tige",
        "morceau",
        "pincée",
      ])
      .optional(),
    note: text.optional(),
    group: text.optional(),
    scaling: z.enum(["linear", "fixed"]).optional(),
    aliases: unique.optional(),
  })
  .refine((i) => !i.unit || i.quantity != null, "Unité sans quantité")
  .refine(
    (i) => i.scaling !== "fixed" || !!i.note,
    "Préciser la quantité fixe",
  );
export const schema = z
  .strictObject({
    id: slug,
    en: englishRecipe.optional(),
    slug,
    title: text,
    description: text.optional(),
    published: z.iso.date().optional(),
    source: text
      .regex(
        /^https:\/\/(www\.)?instagram\.com\/(sharing_is_cooking_\/)?(p|reel)\/[A-Za-z0-9_-]+\/$/,
      )
      .optional(),
    credits: z.array(text).min(1).optional(),
    inspiration: text.optional(),
    image: text.regex(/^images\/recipes\/[a-z0-9-]+\.webp$/),
    alt: text,
    imagePosition: text
      .regex(/^([0-9]{1,2}|100)% ([0-9]{1,2}|100)%$/)
      .optional(),
    categories: unique.refine((a) => a.length > 0),
    tags: unique,
    servings: z.int().positive().max(100).nullable(),
    yieldUnit: text.optional(),
    prepMin: minutes.optional(),
    cookMin: minutes.optional(),
    cookMax: minutes.optional(),
    totalMin: minutes.optional(),
    timeNote: text.optional(),
    scalingNote: text.optional(),
    locked: z.boolean().optional(),
    ingredients: z.array(ingredient).min(1),
    steps: z.array(text).min(1),
  })
  .superRefine((r, ctx) => {
    const error = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (
      r.cookMax !== undefined &&
      (r.cookMin === undefined || r.cookMax < r.cookMin)
    )
      error("Plage de cuisson incorrecte");
    if (
      r.totalMin !== undefined &&
      r.totalMin < (r.prepMin || 0) + (r.cookMax ?? r.cookMin ?? 0)
    )
      error("Durée totale incohérente");
    if (r.yieldUnit && !r.servings) error("Rendement manquant");
    if (r.locked && !r.scalingNote) error("Expliquer les proportions fixes");
    if (r.steps.some((step) => step.includes("{yield}")) && !r.servings)
      error("Rendement manquant dans une étape");
    for (const step of r.steps)
      for (const m of step.matchAll(/\{(\d+)\}/g))
        if (!r.ingredients[Number(m[1])]?.quantity)
          error("Référence de quantité invalide " + m[0]);
  });
// The site requires both languages. Unit tests can also exercise the base schema alone.
export const bilingualSchema = schema.superRefine((r, ctx) => {
  const error = (message: string) => ctx.addIssue({ code: "custom", message });
  const en = r.en;
  if (!en) return error("Traduction anglaise manquante");
  for (const key of [
    "description",
    "timeNote",
    "scalingNote",
    "yieldUnit",
  ] as const)
    if (Boolean(r[key]) !== Boolean(en[key]))
      error("Vérifier la traduction de " + key);
  if (en.steps.length !== r.steps.length) error("Nombre d’étapes différent");
  const placeholders = (step: string) =>
    (step.match(/\{[^}]*\}/g) ?? []).sort().join(",");
  en.steps.forEach((s, k) => {
    if (placeholders(s) !== placeholders(r.steps[k] ?? ""))
      error("Références différentes dans l’étape " + (k + 1));
  });
  for (const i of r.ingredients) {
    if (!i.en || !!i.note !== !!i.en.note || !!i.group !== !!i.en.group)
      error("Traduction incomplète pour " + i.name);
    if (
      (i.en?.unit === "pod" && i.unit !== "gousse") ||
      (i.en?.unit === "sheet" && i.unit !== "feuille")
    )
      error("Unité anglaise incompatible pour " + i.name);
  }
});
export type Recipe = z.infer<typeof schema>;
export type Ingredient = Recipe["ingredients"][number];
