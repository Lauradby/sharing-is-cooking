import { z } from "zod";
const text = z.string().trim().min(1);
const slug = text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const unique = z
  .array(text)
  .refine((a) => a.length === new Set(a).size, "Doublon");
const minutes = z.int().nonnegative();
const ingredient = z
  .strictObject({
    name: text,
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
export type Recipe = z.infer<typeof schema>;
export type Ingredient = Recipe["ingredients"][number];
