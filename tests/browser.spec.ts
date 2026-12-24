import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { readdirSync, readFileSync } from "node:fs";
const slugs = readdirSync("recipes")
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5));
test("ouverture au clavier, recherche, filtres et état vide", async ({
  page,
}) => {
  await page.goto("./");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter((i) => i.loading !== "lazy")
        .map((i) => i.decode()),
    );
  });
  await page.screenshot({ path: test.info().outputPath("accueil.png") });
  await page.keyboard.press("Tab");
  await expect(page.getByText("Aller au contenu")).toBeFocused();
  const open = page.getByRole("link", { name: "Ouvrir le livre" });
  await open.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".scene")).toHaveClass(/opening/);
  await expect(page).toHaveURL(/recettes\/$/);
  await page.locator(".card img").evaluateAll(async (images) => {
    await Promise.all(
      images.map(async (el) => {
        const img = el as HTMLImageElement;
        img.loading = "eager";
        await img.decode();
      }),
    );
  });
  await page.screenshot({ path: test.info().outputPath("bibliotheque.png") });
  const q = page.getByRole("searchbox");
  await expect(page.locator(".card")).toHaveCount(slugs.length);
  for (const term of ["cèpes", "CEPES"]) {
    await q.fill(term);
    await expect(page.locator(".card")).toHaveCount(1);
  }
  await q.fill("");
  await page.getByLabel("Type de repas").selectOption({ label: "Dessert" });
  await page.getByLabel("Temps disponible").selectOption("cookMin/15");
  await page.getByText("Végétarien", { exact: true }).click();
  await expect(page.locator(".card")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".card")).toHaveCount(2);
  await q.fill("zzzz");
  await expect(page.getByText("Aucune recette trouvée")).toBeVisible();
  await page.getByText("Effacer les filtres").click();
  await page
    .getByLabel("Collections")
    .selectOption({ label: "Un dîner à deux" });
  await expect(page.locator(".card")).toContainText("Risotto");
  await page.locator(".card a").click();
  await expect(page).toHaveURL(/recettes\/risotto-aux-cepes\/$/);
});
test("portions, liste, impression et cuisine", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.goto("recettes/tartiflette/");
  await page.screenshot({ path: test.info().outputPath("recette.png") });
  await page.getByLabel("Augmenter").click({ clickCount: 2 });
  await expect(page.locator(".counter")).toContainText("6 personnes");
  await expect(page.locator(".ingredients")).toContainText("300 g · Lardons");
  await expect(page.locator(".ingredients")).toContainText("¾ verre");
  await page.getByRole("checkbox").first().check();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
  await page.getByText("Copier la liste de courses").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "300 g · Lardons",
  );
  await page.getByText("Partager", { exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "tartiflette/?personnes=6",
  );
  await page.getByText("Mode cuisine").click();
  await page.getByText("Suivant").click();
  await expect(page.getByRole("dialog")).toContainText("Étape 2");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".ingredients")).toBeVisible();
  await expect(page.locator("header")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await page.goto("recettes/risotto-aux-cepes/");
  await expect(page.locator(".counter")).toContainText("6 personnes");
  await expect(page.locator(".ingredients")).toContainText(
    "540 g · Riz à risotto",
  );
});
test("tirage, personnes, absence de résultat et frigo", async ({ page }) => {
  await page.goto("on-mange-quoi/");
  await page.screenshot({ path: test.info().outputPath("tirage.png") });
  await page.getByLabel("Augmenter").click({ clickCount: 3 });
  await page.getByText("Végétarien", { exact: true }).click();
  await page.getByText("Surprends-moi !").click();
  await expect(page.getByText("Aucune recette compatible")).toBeVisible();
  await page.getByText("Retirer tous les critères").click();
  await page.getByLabel("Augmenter").click({ clickCount: 3 });
  await page.getByText("Surprends-moi !").click();
  const title = page.locator(".pick h2");
  const first = await title.innerText();
  await page.getByText("Une autre idée").click();
  await expect(title).not.toHaveText(first);
  await page.getByText("C’est parti !").click();
  await expect(page.locator(".counter")).toContainText("3 personnes");
  await page.goto("frigo/");
  await page.getByLabel("Ingrédients disponibles").fill("fraises, concombre");
  await page.getByText("Ajouter", { exact: true }).click();
  await expect(page.locator(".match")).toHaveCount(2);
  await expect(page.locator(".match").first()).toContainText("2 sur 2");
  await expect(page.locator(".match").last()).toContainText("1 sur 2");
});
test("liens directs, photos et HTML statique", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  for (const slug of slugs) {
    const html = readFileSync("dist/recettes/" + slug + "/index.html", "utf8");
    expect(html).toContain("application/ld+json");
    expect(html).toContain("<h1>");
    const response = await page.goto("recettes/" + slug + "/");
    expect(response?.status()).toBe(200);
    await expect(page.locator("article h1")).toBeVisible();
    expect(
      await page
        .locator(".hero-photo img")
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    ).toBeGreaterThan(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});
test("accessibilité et responsive", async ({ page }) => {
  const original = page.viewportSize()!;
  for (const url of [
    "./",
    "recettes/",
    "on-mange-quoi/",
    "frigo/",
    "recettes/tartiflette/",
    "en/",
    "en/recipes/",
    "en/what-to-cook/",
    "en/fridge/",
    "en/recipes/porcini-risotto/",
  ]) {
    await page.setViewportSize(original);
    await page.goto(url);
    const violations = (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations;
    expect
      .soft(violations.map((v) => [url, v.id, v.nodes.map((n) => n.target)]))
      .toEqual([]);
    for (const width of [320, 390, 540, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      expect
        .soft(
          await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          ),
          url + " " + width,
        )
        .toBeLessThanOrEqual(0);
    }
  }
});
test("réduction des animations et menu mobile", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  if (isMobile) {
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(page.locator("nav")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("nav")).toBeHidden();
  }
  await page.getByRole("link", { name: "Ouvrir le livre" }).click();
  await expect(page).toHaveURL(/recettes\/$/);
});
