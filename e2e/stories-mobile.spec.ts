import { expect, test, type Page } from "@playwright/test";

// Mobile stories: going back from a story to the list must never show the two-pane layout,
// not even for a frame. Uses the placeholder stories (lib/e2e-fixtures.ts) so it needs no Firestore.

const MOBILE = { width: 375, height: 812 };

// Records, on every animation frame, any moment where the list is on screen but not full width,
// or where a reader pane or loader is visible at the same time as the list.
async function startLayoutSampler(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __layoutViolations: string[]; __sampling: boolean };
    w.__layoutViolations = [];
    w.__sampling = true;
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
    };
    const sample = () => {
      if (!w.__sampling) return;
      const list = document.querySelector('section[aria-labelledby="stories-list-title"]');
      if (list && visible(list)) {
        const main = document.querySelector("main")!;
        const cs = getComputedStyle(main);
        const content = main.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const width = list.getBoundingClientRect().width;
        if (width < content - 1) w.__layoutViolations.push(`list ${Math.round(width)}px of ${Math.round(content)}px`);
        for (const el of Array.from(document.querySelectorAll('[data-stories-reader], [role="status"]'))) {
          if (visible(el)) w.__layoutViolations.push(`visible beside list: ${el.getAttribute("role") ?? "reader"} ${el.getAttribute("aria-label") ?? ""}`);
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
}

async function stopLayoutSampler(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const w = window as unknown as { __layoutViolations: string[]; __sampling: boolean };
    w.__sampling = false;
    return Array.from(new Set(w.__layoutViolations));
  });
}

async function openStory(page: Page) {
  await page.goto("/stories");
  const list = page.getByRole("region", { name: "Stories" });
  await list.getByRole("button", { name: "Fixture Story One" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Fixture Story One" })).toBeVisible();
  await expect(list).toBeHidden();
  // Opening the menu lets Next prefetch /stories (its Link is in view), which is what makes the router show
  // the route's loading state on the way back. Real visitors hit this whenever the list route is prefetched.
  await page.getByRole("button", { name: "Open navigation" }).click();
  const menu = page.getByRole("dialog", { name: "Navigation" });
  await expect(menu).toBeVisible();
  await page.waitForLoadState("networkidle", { timeout: 3_000 }).catch(() => {});
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
}

async function expectFullWidthList(page: Page) {
  const list = page.getByRole("region", { name: "Stories" });
  await expect(list).toBeVisible();
  await expect(page.locator("[data-stories-reader]")).toBeHidden();
  await expect(page.getByRole("status")).toHaveCount(0);
  const [listW, mainW] = await Promise.all([
    list.evaluate((el) => el.getBoundingClientRect().width),
    page.locator("main").evaluate((el) => {
      const cs = getComputedStyle(el);
      return el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    }),
  ]);
  expect(listW).toBeGreaterThanOrEqual(mainW - 1);
}

for (const scheme of ["dark", "light"] as const) {
  test.describe(`mobile stories back navigation (${scheme})`, () => {
    test.use({ viewport: MOBILE, colorScheme: scheme });

    test.beforeEach(async ({ context, page, baseURL }) => {
      await context.addCookies([{ name: "numu-e2e-admin", value: "1", url: baseURL ?? "http://localhost:3000" }]);
      // Slow the server round trip for each stories navigation so any loading state is on screen long enough to catch.
      await page.route(/\/stories.*[?&]_rsc=/, async (route) => {
        await new Promise((r) => setTimeout(r, 800));
        await route.continue();
      });
    });

    test("the Back to stories button returns straight to a full-width list", async ({ page }) => {
      await openStory(page);
      await startLayoutSampler(page);
      await page.getByRole("button", { name: "Back to stories" }).click();
      await expect(page).toHaveURL(/\/stories\/?$/);
      await expectFullWidthList(page);
      await page.waitForTimeout(1200);
      await expectFullWidthList(page);
      expect(await stopLayoutSampler(page)).toEqual([]);
    });

    test("opening a story from the list never shows the list beside another pane", async ({ page }) => {
      await page.goto("/stories");
      await expect(page.getByRole("region", { name: "Stories" })).toBeVisible();
      await startLayoutSampler(page);
      await page.getByRole("region", { name: "Stories" }).getByRole("button", { name: "Fixture Story Two" }).click();
      await expect(page.getByRole("heading", { level: 1, name: "Fixture Story Two" })).toBeVisible();
      expect(await stopLayoutSampler(page)).toEqual([]);
    });

    test("the browser back button returns straight to a full-width list", async ({ page }) => {
      await openStory(page);
      await startLayoutSampler(page);
      await page.goBack();
      await expect(page).toHaveURL(/\/stories\/?$/);
      await expectFullWidthList(page);
      await page.waitForTimeout(1200);
      await expectFullWidthList(page);
      expect(await stopLayoutSampler(page)).toEqual([]);
    });
  });
}
