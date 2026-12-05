import { expect, test, type Locator, type Page } from "@playwright/test";

// Pages that share the refreshed look. /stories has its own split layout and is tested separately.
const contentPages = [
  { route: "/learn", title: "Learn" },
  { route: "/dictionary", title: "Dictionary" },
  { route: "/store", title: "Store" },
  { route: "/settings", title: "Settings" },
];
const allRoutes = ["/", ...contentPages.map((p) => p.route), "/stories", "/stories/A%20Bird%20Story"];

const MOBILE = { width: 375, height: 812 };
const DESKTOP = { width: 1280, height: 800 };
const MIN_TAP = 44;

async function isCard(card: Locator): Promise<boolean> {
  return card.evaluate((el) => {
    const s = getComputedStyle(el);
    const radius = parseFloat(s.borderTopLeftRadius) || 0;
    const border = (parseFloat(s.borderTopWidth) || 0) > 0 && s.borderTopStyle !== "none";
    const shadow = s.boxShadow !== "none" && s.boxShadow !== "";
    return radius > 0 && (border || shadow);
  });
}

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

// Visible interactive controls smaller than the minimum tap target. Links inside running
// text (paragraphs, list items of prose) are exempt, as WCAG 2.5.8 allows.
async function smallTapTargets(page: Page): Promise<string[]> {
  return page.evaluate((min) => {
    const selector =
      'a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="menuitem"]';
    const out: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(selector))) {
      if (el.closest('p, [aria-hidden="true"]')) continue;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || s.visibility === "hidden" || s.display === "none") continue;
      if (r.width < min - 0.5 || r.height < min - 0.5) {
        const name = el.getAttribute("aria-label") || el.textContent?.trim() || el.tagName;
        out.push(`${el.tagName.toLowerCase()} "${name.slice(0, 40)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
      }
    }
    return out;
  }, MIN_TAP);
}

async function gotoSettled(page: Page, route: string) {
  await page.goto(route);
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
  // The account menu renders after hydration.
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
}

test.describe("mobile layout at 375px", () => {
  test.use({ viewport: MOBILE });

  for (const route of allRoutes) {
    test(`${route} fits the screen and has 44px tap targets`, async ({ page }) => {
      await gotoSettled(page, route);
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, "horizontal overflow").toBeLessThanOrEqual(MOBILE.width);
      expect(await smallTapTargets(page)).toEqual([]);
    });
  }

  test("the open navigation menu has 44px tap targets", async ({ page }) => {
    await gotoSettled(page, "/");
    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
    expect(await smallTapTargets(page)).toEqual([]);
  });
});

test.describe("mobile navigation menu", () => {
  test.use({ viewport: MOBILE });

  test("opens and closes from the keyboard and is announced as a dialog", async ({ page }) => {
    await gotoSettled(page, "/learn");
    const toggle = page.getByRole("button", { name: "Open navigation" });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveAttribute("aria-haspopup", "dialog");

    await toggle.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "Navigation" });
    await expect(dialog).toBeVisible();
    const nav = dialog.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Stories" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Learn" })).toHaveAttribute("aria-current", "page");
    // Focus moves into the dialog.
    await expect
      .poll(() => dialog.evaluate((el) => el.contains(document.activeElement)))
      .toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test("navigates with a keyboard-activated link and closes", async ({ page }) => {
    await gotoSettled(page, "/");
    await page.getByRole("button", { name: "Open navigation" }).click();
    const dialog = page.getByRole("dialog", { name: "Navigation" });
    await dialog.getByRole("link", { name: "Stories" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/stories/);
    await expect(dialog).toBeHidden();
  });

  test("desktop shows the inline nav and hides the menu button", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await gotoSettled(page, "/learn");
    await expect(page.getByRole("button", { name: "Open navigation" })).toBeHidden();
    const nav = page.getByRole("banner").getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Learn" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current", /.+/);
  });
});

test.describe("shared look", () => {
  test("header brand links home and the active link uses the clay accent", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await gotoSettled(page, "/learn");
    await expect(page.getByRole("banner").getByRole("link", { name: "Numu-Know" })).toHaveAttribute("href", "/");
    const active = page.getByRole("banner").getByRole("link", { name: "Learn" });
    const border = await active.evaluate((el) => getComputedStyle(el).borderBottomColor);
    expect(border).toBe(await resolveColor(page, "var(--mantine-color-clay-7)"));
  });

  for (const scheme of ["light", "dark"] as const) {
    for (const { route, title } of contentPages) {
      test(`${route} has a page header and card in ${scheme} mode`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme });
        await gotoSettled(page, route);
        await expect(page.getByRole("main")).toHaveCount(1);
        await expect(page.locator("h1")).toHaveCount(1);
        await expect(page.getByRole("heading", { level: 1 })).toContainText(title);

        const accent = page.locator("[data-accent]").first();
        await expect(accent).toBeVisible();
        expect(await accent.evaluate((el) => getComputedStyle(el).color)).toBe(
          await resolveColor(page, scheme === "light" ? "var(--mantine-color-clay-7)" : "var(--mantine-color-clay-4)"),
        );

        const card = page.locator("main .mantine-Card-root").first();
        await expect(card).toBeVisible();
        expect(await isCard(card)).toBe(true);
      });
    }
  }
});

test.describe("stories", () => {
  test("list and reader are cards like the home page", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await gotoSettled(page, "/stories");
    const list = page.getByRole("region", { name: "Stories" });
    await expect(list).toBeVisible();
    expect(await isCard(list)).toBe(true);
    await expect(list.getByRole("textbox", { name: "Search stories" })).toBeVisible();

    const reader = page.locator("[data-stories-reader]");
    await expect(reader).toBeVisible();
    expect(await isCard(reader)).toBe(true);
    await expect(page.getByRole("main")).toHaveCount(1);
  });

  test("on mobile a story shows an accessible back button", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await gotoSettled(page, "/stories/A%20Bird%20Story");
    await expect(page.getByRole("region", { name: "Stories" })).toBeHidden();
    const back = page.getByRole("button", { name: "Back to stories" });
    await expect(back).toBeVisible();
    await back.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/stories\/?$/);
    await expect(page.getByRole("region", { name: "Stories" })).toBeVisible();
  });
});
