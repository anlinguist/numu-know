import { expect, test, type Locator, type Page } from "@playwright/test";

const HERO_TITLE = "Pesa mu kemmana!";
const INTRO = "Learn the Numu language through interlinear texts and stories.";
const PHOTO_ALT = "josue with walker river paiute tribe shirt";

async function isCard(card: Locator): Promise<boolean> {
  return card.evaluate((el) => {
    const s = getComputedStyle(el);
    const radius = parseFloat(s.borderTopLeftRadius) || 0;
    const border = (parseFloat(s.borderTopWidth) || 0) > 0 && s.borderTopStyle !== "none";
    const shadow = s.boxShadow !== "none" && s.boxShadow !== "";
    return radius > 0 && (border || shadow);
  });
}

// Resolves a CSS colour expression to the computed rgb() string in the page.
async function resolveColor(page: Page, value: string): Promise<string> {
  return page.evaluate((v) => {
    const probe = document.createElement("span");
    probe.style.color = v;
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  }, value);
}

test.describe("home page", () => {
  test("has a single h1 in a hero region with the intro", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveCount(1);
    const hero = page.getByRole("region", { name: HERO_TITLE });
    await expect(hero).toBeVisible();
    await expect(hero.getByRole("heading", { level: 1, name: HERO_TITLE })).toBeVisible();
    await expect(hero.getByText(INTRO)).toBeVisible();
  });

  test("welcome and about sections are h2-named card regions", async ({ page }) => {
    await page.goto("/");
    const regions = page.getByRole("region").filter({ has: page.getByRole("heading", { level: 2 }) });
    const welcome = regions.filter({ has: page.getByRole("img", { name: PHOTO_ALT }) });
    await expect(welcome).toHaveCount(1);
    await expect(welcome.getByText("Haoo", { exact: true })).toBeVisible();
    await expect(welcome.getByText(/My name is Josh/)).toBeVisible();
    expect(await isCard(welcome.locator("[data-home-card]"))).toBe(true);

    // The about post is only available when the WordPress API is reachable.
    const about = page.locator("[data-home-section='about']");
    if ((await about.count()) > 0) {
      await expect(about).toHaveRole("region");
      await expect(about.getByRole("heading", { level: 2 })).toBeVisible();
      expect(await isCard(about.locator("[data-home-card]"))).toBe(true);
    }
  });

  test("has no empty sections and no separators", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1").first()).toBeVisible();
    const separators = page.locator("body :is(hr, [role='separator'], .mantine-Divider-root):not(header *)");
    await expect(separators).toHaveCount(0);
    const sections = page.locator("section");
    for (const section of await sections.all()) {
      expect((await section.innerText()).trim().length).toBeGreaterThan(0);
    }
  });

  for (const scheme of ["light", "dark"] as const) {
    test(`uses the clay accent in ${scheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", scheme);
      const clay6 = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--mantine-color-clay-6").trim(),
      );
      expect(clay6).not.toBe("");

      const accent = page.getByRole("region", { name: HERO_TITLE }).locator("[data-home-accent]").first();
      await expect(accent).toBeVisible();
      const actual = await accent.evaluate((el) => getComputedStyle(el).color);
      const expected = await resolveColor(
        page,
        scheme === "light" ? "var(--mantine-color-clay-7)" : "var(--mantine-color-clay-4)",
      );
      expect(actual).toBe(expected);
    });
  }

  test("stacks the photo above the text on mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const img = page.getByRole("img", { name: PHOTO_ALT });
    await expect(img).toBeVisible();
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(390);
    const imgBox = (await img.boundingBox())!;
    const txtBox = (await page.getByText("Haoo", { exact: true }).boundingBox())!;
    expect(imgBox.y + imgBox.height).toBeLessThanOrEqual(txtBox.y + 1);
  });

  test("places the photo beside the text on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const img = page.getByRole("img", { name: PHOTO_ALT });
    await expect(img).toBeVisible();
    const imgBox = (await img.boundingBox())!;
    const txtBox = (await page.getByText("Haoo", { exact: true }).boundingBox())!;
    expect(imgBox.x + imgBox.width).toBeLessThanOrEqual(txtBox.x + 1);
    expect(txtBox.y).toBeLessThan(imgBox.y + imgBox.height);
  });

  test("hovering an interlinear word shows its gloss", async ({ page }) => {
    await page.goto("/");
    await page.getByText("Haoo", { exact: true }).hover();
    const dropdown = page.locator(".mantine-HoverCard-dropdown");
    await expect(dropdown).toBeVisible();
    await expect(dropdown.getByText("how", { exact: true })).toBeVisible();
  });
});
