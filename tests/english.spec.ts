import { test, expect } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import type { Recipe } from "../src/schema";

test("EN · keep filters, search and portions when changing language", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("./");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images]
        .filter((i) => i.loading !== "lazy")
        .map((i) => i.decode()),
    );
  });
  await page.screenshot({ path: test.info().outputPath("home-en.png") });
  await page.getByRole("link", { name: "Open the book" }).click();
  await expect(page).toHaveURL(/\/en\/recipes\/$/);
  const q = page.getByRole("searchbox");
  await q.fill("zucchini");
  await expect(page.locator(".card")).toHaveCount(2);
  await q.fill("PORCINI");
  await page.getByLabel("Meal type").selectOption({ label: "Dinner" });
  await page
    .getByLabel("Collections")
    .selectOption({ label: "Dinner for two" });
  await expect(page.locator(".card")).toContainText("Porcini mushroom risotto");
  await page.getByRole("link", { name: "Français" }).click();
  await expect(page.getByRole("searchbox")).toHaveValue("PORCINI");
  await expect(page.locator(".card")).toContainText("Risotto aux cèpes");
  await page.locator(".card a").click();
  await page.getByLabel("Augmenter").click({ clickCount: 2 });
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/recipes\/porcini-risotto\/\?people=4$/);
  await expect(page.locator(".counter")).toContainText("4 people");
  await expect(page.locator(".ingredients")).toContainText(
    "360 g · Risotto rice",
  );
  await page.getByText("Copy shopping list").click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "4 cloves · Garlic",
  );
  await page.getByText("Share", { exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    "en/recipes/porcini-risotto/?people=4",
  );
  await page.getByText("Cooking mode").click();
  await expect(page.getByRole("dialog")).toContainText(
    "Bring 1,000 ml of water to the boil.",
  );
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByRole("dialog")).toContainText("Step 2 of 10");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Français" }).click();
  await expect(page).toHaveURL(/\/recettes\/risotto-aux-cepes\/\?personnes=4$/);
  await expect(page.locator("h1")).toHaveText("Risotto aux cèpes");
  await expect(page.locator(".counter")).toContainText("4 personnes");
});

test("EN · fridge, mystery card and empty states", async ({ page }) => {
  await page.goto("en/fridge/");
  await page.getByLabel("Ingredients on hand").fill("strawberry, cucumber");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator(".match")).toHaveCount(2);
  await expect(page.locator(".match").first()).toContainText("2 of 2");
  await expect(page.locator(".match").last()).toContainText("1 of 2");
  await page.goto("en/what-to-cook/");
  await page.getByLabel("Increase").click({ clickCount: 3 });
  await page.getByRole("button", { name: "Vegetarian" }).click();
  await page.getByText("Surprise me!").click();
  await expect(page.getByText("No matching recipes")).toBeVisible();
  await page.getByRole("button", { name: "Vegetarian" }).click();
  await page.getByText("Surprise me!").click();
  const first = await page.locator(".pick h2").innerText();
  await page.getByText("Another idea").click();
  await expect(page.locator(".pick h2")).not.toHaveText(first);
  await page.getByText("Let’s cook!").click();
  await expect(page).toHaveURL(/\/en\/recipes\//);
  await expect(page.locator(".counter")).toHaveText("3 people");
});

test("EN · direct links, translated metadata and alternate URLs", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  for (const file of readdirSync("recipes").filter((f) =>
    f.endsWith(".json"),
  )) {
    const r: Recipe = JSON.parse(readFileSync("recipes/" + file, "utf8"));
    const path = "en/recipes/" + r.en!.slug + "/";
    const html = readFileSync("dist/" + path + "index.html", "utf8");
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('"inLanguage":"en"');
    expect(html).toContain('hreflang="fr"');
    expect(html).toContain('hreflang="en"');
    expect(html).toContain('property="og:locale" content="en_GB"');
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(r.en!.title);
    await expect(page.locator(".hero-photo img")).toHaveAttribute(
      "alt",
      r.en!.alt,
    );
    await expect(page.locator(".language a")).toHaveAttribute(
      "href",
      "/sharing-is-cooking/recettes/" + r.slug + "/",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});
